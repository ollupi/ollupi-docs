package main

import (
	"context"
	"errors"
	"flag"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	extprocv3 "github.com/envoyproxy/go-control-plane/envoy/service/ext_proc/v3"
	"github.com/ollupi/ollupi/account"
	"github.com/ollupi/ollupi/auth"
	"github.com/ollupi/ollupi/catalog"
	"github.com/ollupi/ollupi/gateway"
	"github.com/ollupi/ollupi/host"
	"github.com/ollupi/ollupi/pkg/llm"
	"github.com/ollupi/ollupi/pkg/sandbox"
	"github.com/ollupi/ollupi/policy"
	"github.com/ollupi/ollupi/router"
	"github.com/ollupi/ollupi/router/extproc"
	"github.com/ollupi/ollupi/sandbox/cloudflare"
	"github.com/ollupi/ollupi/shard"
	"golang.org/x/sync/errgroup"
	"google.golang.org/grpc"
)

func main() {
	role := flag.String("role", "", "shard, router or callout")
	catalogPath := flag.String("catalog", "", "absolute path to the shared catalog")
	listen := flag.String("listen", "", "listen address, e.g. 127.0.0.1:9001")
	id := flag.String("shard", "", "shard ID")
	home := flag.String("home", "", "absolute path to the shard home")
	advertise := flag.String("advertise", "", "address for the router to reach this process")
	flag.Parse()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	cat, err := catalog.OpenSQL(*catalogPath)
	if err != nil {
		log.Fatal(err)
	}
	defer cat.Close()

	switch *role {
	case "router":
		err = runRouter(ctx, *listen, cat)
	case "callout":
		err = runCallout(ctx, *listen, cat)
	case "shard":
		err = runShard(ctx, *id, *home, *listen, *advertise, cat)
	default:
		err = errors.New("-role must be shard, router or callout")
	}
	if err != nil {
		log.Fatal(err)
	}
}

// authenticate maps demo tokens to users. Authenticate users upstream.
func authenticate(_ context.Context, token string) (auth.Identity, error) {
	for pair := range strings.SplitSeq(os.Getenv("OLLUPI_TOKENS"), ",") {
		t, user, ok := strings.Cut(pair, "=")
		if ok && t != "" && t == token {
			return auth.Identity{User: user}, nil
		}
	}
	return auth.Identity{}, auth.ErrUnknownToken
}

func runRouter(ctx context.Context, listen string, cat catalog.Catalog) error {
	locator, err := router.NewLocator(authenticate, cat)
	if err != nil {
		return err
	}
	server := &http.Server{Addr: listen, Handler: router.NewRouter(locator), ReadHeaderTimeout: 5 * time.Second}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		server.Shutdown(shutdown)
	}()
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

func runCallout(ctx context.Context, listen string, cat catalog.Catalog) error {
	locator, err := router.NewLocator(authenticate, cat)
	if err != nil {
		return err
	}
	ln, err := net.Listen("tcp", listen)
	if err != nil {
		return err
	}
	server := grpc.NewServer()
	extprocv3.RegisterExternalProcessorServer(server, extproc.New(locator))
	go func() {
		<-ctx.Done()
		server.GracefulStop()
	}()
	return server.Serve(ln)
}

func runShard(ctx context.Context, id, home, listen, advertise string, cat catalog.Catalog) error {
	public, err := url.Parse(advertise)
	if err != nil || public.Hostname() == "" {
		return errors.New("-advertise must be a URL such as http://10.0.0.1:9001")
	}
	member := &shard.Member{ID: id, Address: advertise, Accepting: true, Catalog: cat, TTL: 15 * time.Second}

	bridge, err := cloudflare.New(cloudflare.Config{
		BaseURL: os.Getenv("SANDBOX_API_URL"),
		APIKey:  os.Getenv("SANDBOX_API_KEY"),
	})
	if err != nil {
		return err
	}

	h, err := host.New(ctx, host.Config{
		Home:        home,
		Name:        "shard-" + id,
		Permissions: policy.Settings{ApprovalPolicy: string(policy.OnRequest)},
		Sandboxes:   map[string]sandbox.Provider{"cloudflare": bridge},
		Sandbox:     "cloudflare",
		Gateway: &gateway.Options{
			Authenticate: authenticate,
			Admit:        member.Admit,
			AllowedHosts: []string{public.Hostname()},
		},
	})
	if err != nil {
		return err
	}
	defer h.Close()

	// A standby waits for the lease before listening.
	return member.Run(ctx, h.Store, func(ctx context.Context) error {
		if err := h.App.SetCatalog(ctx, []account.ModelProvider{{
			ID: "openai", API: account.OpenAI, APIKey: os.Getenv("OPENAI_API_KEY"),
			Models: []account.ProviderModel{{
				Name: "gpt-5.2", Calls: 4, Limits: llm.Limits{Context: 400_000, Output: 128_000},
			}},
		}}); err != nil {
			return err
		}
		ln, err := net.Listen("tcp", listen)
		if err != nil {
			return err
		}
		g, ctx := errgroup.WithContext(ctx)
		g.Go(func() error { return h.Run(ctx) })
		g.Go(func() error { return h.Gateway.Serve(ctx, ln) })
		return g.Wait()
	})
}
