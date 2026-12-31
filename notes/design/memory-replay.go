// Run from the Ollupi engine root with go run -tags sqlite_fts5 <path>/memory-replay.go.
// Only synthetic data is used. No model, user database or network service is required.
package main

import (
	"context"
	"fmt"
	"os"
	"runtime"
	"slices"
	"time"

	"github.com/ollupi/ollupi/account"
	"github.com/ollupi/ollupi/memory"
	"github.com/ollupi/ollupi/store"
	"github.com/ollupi/ollupi/store/sqlite"
)

func check(err error) {
	if err != nil {
		panic(err)
	}
}

func main() {
	fmt.Println(runtime.Version(), runtime.GOOS, runtime.GOARCH)
	now := time.Now().UTC()
	local := memory.Local("demo")
	seed := memory.Memory{
		ID: "release", User: "demo", Place: local, Topic: "交付语言", Kind: memory.Decision,
		Text: "面向海外客户的发布说明用英文。", AppliesTo: "海外客户的发布说明",
		Keywords: []string{"海外客户", "发布说明"}, Status: memory.Active, Created: now, Updated: now,
		Sources: []memory.Source{{Thread: "demo", Item: "a"}},
	}
	profile := memory.Memory{
		ID: "style", User: "demo", Place: memory.GlobalPlace, Origin: "demo", Topic: "回复风格",
		Kind: memory.Preference, Text: "先写结论。", Profile: true, Status: memory.Active,
	}
	edited, err := memory.Edit(profile, "先写结论，再附证据。", now)
	check(err)
	for _, tc := range []struct {
		note  memory.Memory
		query string
	}{
		{seed, "给海外客户写发布说明"},
		{seed, "给国外买家写版本更新公告"},
		{seed, "给国内客户写发布说明"},
		{seed, ""},
		{profile, "分析构建失败"},
		{edited, "分析构建失败"},
		{memory.Forget(seed, now), "给海外客户写发布说明"},
	} {
		r := memory.Recall([]memory.Memory{tc.note}, 1000, tc.query)
		result := "none"
		if len(r.Memories) > 0 {
			result = "title"
			if r.Memories[0].Text != "" {
				result = "body"
			}
		}
		fmt.Printf("%s edited=%t status=%s %q => %s\n", tc.note.ID, tc.note.UserEdited, tc.note.Status, tc.query, result)
	}

	dir, err := os.MkdirTemp("", "ollupi-memory-replay-")
	check(err)
	defer os.RemoveAll(dir)
	db, err := sqlite.Open(dir)
	check(err)
	defer db.Close()
	ctx := context.Background()
	check(db.Update(ctx, func(tx store.Tx) error {
		return tx.EnsureUser("demo", account.NewEnvironment("demo", "local", nil))
	}))
	total := 0
	for _, size := range []int{100, 1000, 10000} {
		check(db.Update(ctx, func(tx store.Tx) error {
			for ; total < size; total++ {
				m := seed
				if total > 0 {
					m.ID = fmt.Sprintf("n%05d", total)
					m.Topic = "组件 " + m.ID
					m.Kind = memory.Fact
					m.Text = "组件 " + m.ID + " 的构建配置由独立任务维护。"
					m.AppliesTo = "组件编译"
					m.Keywords = []string{m.ID, "构建"}
				}
				if err := tx.PutMemory(m); err != nil {
					return err
				}
			}
			return nil
		}))
		var timings []time.Duration
		for i := -5; i < 100; i++ {
			start := time.Now()
			var notes []memory.Memory
			check(db.Read(ctx, func(rd store.Reader) (err error) {
				notes, err = rd.Memories("demo", memory.GlobalPlace, local)
				return err
			}))
			r := memory.Recall(notes, 1000, "给海外客户写发布说明")
			took := time.Since(start)
			if len(notes) != size || len(r.Memories) != 1 || r.Memories[0].ID != seed.ID || r.Memories[0].Text == "" {
				panic("unexpected benchmark result")
			}
			if i >= 0 {
				timings = append(timings, took)
			}
		}
		slices.Sort(timings)
		fmt.Printf("N=%d p50=%v p95=%v\n", size, timings[49], timings[94])
	}
}
