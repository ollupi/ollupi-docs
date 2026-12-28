"""Build local scheduling illustrations. Run with zh or en as the argument."""
import argparse
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("language", choices=("zh", "en"))
language = parser.parse_args().language
OUT = Path(__file__).resolve().parents[2] / "docs" / language / "engine"

INK, MUTED, FAINT = "#202b39", "#475664", "#556370"
BLUE, MINT, GOLD, CORAL, LILAC = "#9cd5ff", "#91e4c3", "#ffc451", "#ff875a", "#c8bcff"
TINT, TINT_2, LINE = "#e1f3ff", "#c6f5e3", "#8296a2"
ROSE_TINT, ROSE_LINE = "#fff0df", "#c68e76"
GRID, RULE, BASE, PAPER = "#d4d9d5", "#bfc5c1", "#b7c5d2", "#fffbef"
FONT = '"Chalkboard SE", "Comic Sans MS", "Heiti SC", "PingFang SC", "Microsoft YaHei", Arial, sans-serif'
MONO = "ui-monospace, 'SF Mono', Menlo, monospace"
# Hand-drawn version of the seated Ollupi wolf in ollupi-desktop/assets/brand.
# Its pointed ears, dark saddle and curled tail stay legible at icon size.
WOLF = """
<g transform="translate(-50 -53)" stroke="#202b39" stroke-width="2.9" stroke-linejoin="round" stroke-linecap="round">
<path fill="#df9753" d="M48 28Q49 17 56 5Q58 1 61 6L66 25Z"/>
<path fill="#ffe0a3" stroke="none" d="M54 21L59 10L62 22Z"/>
<path fill="#ecaa63" d="M23 94Q9 89 16 72Q21 62 34 54L31 52Q37 48 40 40
 Q35 26 32 9Q32 4 37 7Q46 12 52 21Q67 18 74 30L90 35Q97 38 90 44
 Q85 48 74 49Q67 56 68 69L71 86Q77 87 76 92Q76 96 70 96H63Q59 96 59 91
 Q58 97 53 97H27Z"/>
<path fill="#423851" stroke="none" d="M15 81Q12 67 36 54L34 52Q40 46 41 38L48 40
 Q49 51 38 62Q24 73 22 86Z"/>
<path fill="#fff1ce" stroke="none" d="M37 12Q42 15 48 24L41 28Z
 M50 44Q62 45 75 39L89 39Q90 45 73 48Q62 58 67 82Q53 74 55 62L50 65Q54 53 50 44Z"/>
<path fill="none" d="M59 91L57 75M45 70Q53 77 47 87Q54 86 55 92" stroke-width="2.2"/>
<path fill="#edab65" d="M20 76Q5 74 5 85Q5 97 24 99Q41 101 51 94
 Q55 90 51 87Q49 85 43 86Q27 89 20 76Z"/>
<path fill="#423851" stroke="none" d="M37 88L43 87Q51 85 51 90Q52 94 36 97L39 93L35 93Z"/>
<path fill="none" stroke="#fff7dc" stroke-width="2.8" d="M12 83Q14 80 18 81M46 31L48 30M52 28Q56 26 59 26"/>
<path fill="none" stroke="#70533e" stroke-width="1.6" d="M30 76L33 72M34 78L38 73M38 79L41 75"/>
<ellipse cx="58" cy="43" rx="5" ry="2.6" fill="#f77d56" stroke="none"/>
<ellipse cx="67" cy="34" rx="4.2" ry="5.3" fill="#202b39" stroke="none"/>
<circle cx="68.3" cy="32.1" r="1.45" fill="white" stroke="none"/>
<path fill="#202b39" stroke-width="1.8" d="M86 35Q96 34 93 40L90 42Q84 40 86 35Z"/>
<path fill="none" stroke-width="2.1" d="M71 43Q76 47 82 42"/>
<path fill="none" stroke-width="2.5" d="M79 21l5 -7M84 26l8 -3"/>
</g>"""


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


class Sheet:
    def __init__(self, width, height, title, scale=1):
        self.p = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width * scale}" height="{height * scale}" stroke-linecap="round" stroke-linejoin="round">',
            f'<title>{esc(title)}</title>',
            '<defs><pattern id="paper" width="15" height="15" patternUnits="userSpaceOnUse">'
            f'<rect width="15" height="15" fill="{PAPER}"/><circle cx="8" cy="7" r=".8" fill="#dbd7c9"/></pattern>'
            '<pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
            f'<rect width="10" height="10" fill="{PAPER}"/><path d="M0 0V10" stroke="{BASE}" stroke-width="3"/></pattern>'
            '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">'
            f'<path d="M0 1L9 5L0 9L2 5Z" fill="{INK}"/></marker></defs>',
            f'<rect width="{width}" height="{height}" fill="url(#paper)"/>',
            f'<style>text {{ font-family: {FONT}; fill: {INK}; font-weight: 600 }}</style>',
        ]

    def wolf(self, x, y, scale=1):
        self.add(f'<g transform="translate({x} {y}) scale({scale})">{WOLF}</g>')

    def highlight(self, x, y, width, color, stroke=11):
        self.add(f'<path d="M{x} {y}q{width * .5} -4 {width} -1" stroke="{color}" stroke-width="{stroke}" fill="none"/>')

    def add(self, s):
        self.p.append(s)

    def text(self, x, y, s, cls, anchor="start", style=""):
        st = f' style="{style}"' if style else ""
        self.p.append(f'<text class="{cls}" x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}"{st}>{esc(s)}</text>')

    def save(self, name):
        with open(OUT / name.replace("-zh.svg", ".svg"), "w") as f:
            f.write("\n".join(self.p + ["</svg>"]) + "\n")


EN = {
    "调度粒度  ·  从用户到单次调用": "Scheduling, from a user to a single call",
    "一个用户可以有多个会话。每个会话只推进当前轮，一轮可以多次申请执行槽、模型名额和工具槽。": "A user can own several threads. Only the current turn advances in each thread.",
    "用户": "User", "按人算份额": "Shares", "会话": "Thread", "新接管时主会话优先": "Roots first",
    "轮次": "Turn", "同一会话依次推进，插话并入当前轮": "In order per thread. Steering joins the active turn.",
    "用户甲": "User A", "用户乙": "User B", "主会话 A": "Root A", "子会话 B": "Child B", "主会话 C": "Root C",
    "A1  当前轮": "A1  Current", "A2  排队": "A2  Queued", "B1  当前轮": "B1  Current",
    "C1  当前轮": "C1  Current", "C2  排队": "C2  Queued", "C3  定时任务": "C3  Scheduled",
    "展开 C1  ·  会话 C 从接管到交回，一直持有 1 个接管名额": "Turn C1  ·  Thread C holds one place in the ownership window throughout",
    "第 1 步   准备问题": "1   Prepare the request", "第 2 步   检查权限": "2   Check permissions",
    "第 3 步   汇总结果": "3   Combine results", "模型请求 1": "Model request 1", "模型请求 2": "Model request 2",
    "占 1 个模型名额": "1 model permit", "同一工具批次": "One batch", "读取文件 1": "Read file 1", "读取文件 2": "Read file 2",
    "共占 2 个槽，等两份结果": "2 slots, wait for both results",
    "会话调度器   ·   共用一个事件循环": "Thread scheduler   ·   One shared event loop",
    "工具调度器   ·   独立事件循环": "Tool scheduler   ·   Own loop",
    "Agent 执行": "Agent steps", "每推进一步申请 1 个槽": "1 slot per step",
    "全局上限和每用户上限": "Host and per-user limits",
    "LLM 推理": "LLM calls", "每个请求申请 1 个名额": "1 permit per request",
    "共享同一额度的用户轮转": "Rotate users within a pool",
    "工具执行": "Tool calls", "每次调用申请 1 个槽": "1 slot per invocation",
    "前台和后台共用工具槽": "Foreground and background",
    "C1 轮次如何交接资源": "Resource handoffs in turn C1",
    "从会话 C 的当前轮看每一步占用的名额。每列表示一个阶段，宽度不代表时长。": "Each column represents a stage. Its width is independent of elapsed time.",
    "排队": "Queue", "准备问题": "Prepare", "等模型": "Wait", "推理": "Infer", "等恢复": "Wait",
    "检查权限": "Check", "并行读": "Read", "汇总结果": "Merge", "回答": "Reply", "结束": "End",
    "接管名额": "Ownership", "Agent 槽": "Agent slot", "模型名额": "LLM permit", "工具槽": "Tool slots",
    "持续持有 1 个接管名额": "The scheduler retains ownership of thread C",
    "第 1 步": "Step 1", "第 2 步": "Step 2", "第 3 步": "Step 3", "请求 1": "Call 1", "请求 2": "Call 2", "执行顺序": "Order",
    "黄色列只保留接管名额，Agent 槽可供其他会话使用。每个色块占 1 个名额，两个并行调用各占 1 个工具槽。": "Yellow columns retain ownership only. Each parallel file read uses its own tool slot.",
    "名额由谁共享，下一次分给谁？": "Who shares capacity and who goes next?",
    "三个独立示例。紫色表示会话接管，蓝色表示 Agent 步骤，绿色表示模型请求，橙色表示工具调用。": "Purple for owned threads, blue for agent steps, green for model requests and orange for tools.",
    "01   按用户分接管名额，按步骤分 Agent 槽": "01   Share ownership by user and execution slots by step",
    "接管上限为 6，每人的软份额为 3。甲占 4 个，乙占 1 个。两人都有同级会话排队，剩余名额给乙。": "Each user gets a soft share of 3. A holds 4 places and B holds 1. At equal priority, B gets the last place.",
    "模型推理": "Inference", "执行步骤": "Agent step", "等工具": "Tool wait",
    "接管 6 个会话": "6 threads", "只有 3 个会话在执行 Agent 步骤，其余 3 个会话暂时不占 Agent 槽。": "Only 3 threads hold agent slots. The other 3 are waiting or calling a model.",
    "02   按共享额度分组，每次派发一个模型请求": "02   Rotate users within each shared pool",
    "甲和乙共用额度 X。用户间轮转，同一用户的请求按入队顺序派发。额度 Y 可以独立派发，无需等 X 空闲。": "A and B take turns in pool X. Each user's requests stay in order. Pool Y can dispatch independently.",
    "按用户排队": "Per-user queues", "派发顺序": "Dispatch order", "额度 X": "Pool X", "额度 Y": "Pool Y",
    "03   工具按单次调用分槽，前台和后台共用上限": "03   Foreground and background calls use the same slots",
    "甲的前台批次含两次读取，乙有一个后台任务。共 4 个槽，甲已用 2 个，乙已用 1 个，空出的槽先给乙。": "A has two reads queued and holds two slots. B holds one slot, so B's background task gets the fourth.",
    "前台": "Front", "后台": "Back", "甲 · 读取 1": "A · Read 1", "甲 · 读取 2": "A · Read 2", "乙 · 后台任务": "B · Job",
    "乙 · 后台": "B · Job", "4 个槽各运行 1 次调用": "4 slots running one call each",
}


def translate(text):
    if language == "zh" or text.isdigit():
        return text
    if text in EN:
        return EN[text]
    user = {"甲": "A", "乙": "B", "丙": "C"}[text[0]]
    return user + text[1:].replace("会话", "Thread")


def scheduling():
    """Scheduling units, a resource timeline and per-user allocation examples."""
    def label(x, y, value, size=21, anchor="middle", color=INK):
        value = translate(value)
        f.text(x, y, value, "label", anchor, f"font-size:{size}px;fill:{color}")

    def panel(height, title, description):
        title, description = translate(title), translate(description)
        sheet = Sheet(1200, height, title)
        sheet.add(f"<desc>{esc(description)}</desc>")
        sheet.wolf(72, 62, .86)
        sheet.highlight(139, 54, 114, GOLD, 16)
        sheet.text(136, 56, title, "title", style="font-size:32px;font-weight:700")
        sheet.text(138, 94, description, "subtitle", style=f"font-size:20px;fill:{MUTED}")
        return sheet

    def box(x, y, width, height, fill, label_text="", stroke=INK, dash=""):
        f.add(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="9" '
              f'fill="{fill}" stroke="{stroke}" stroke-width="2" stroke-dasharray="{dash or "none"}"/>')
        if label_text:
            label(x + width / 2, y + height / 2 + 7, label_text)

    def path(d, end=False, color=INK):
        marker = ' marker-end="url(#arrow)"' if end else ""
        f.add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2.5"{marker}/>')

    def arrow(x, y, length):
        path(f"M{x} {y}h{length}", True)

    # Follow the same turn from the user's queue to individual reservations.
    f = panel(1136, "调度粒度  ·  从用户到单次调用",
              "一个用户可以有多个会话。每个会话只推进当前轮，一轮可以多次申请执行槽、模型名额和工具槽。")
    box(32, 130, 1136, 304, "#fffef8", stroke=LINE)
    for x, title, note in [(60, "用户", "按人算份额"), (274, "会话", "新接管时主会话优先"),
                           (548, "轮次", "同一会话依次推进，插话并入当前轮")]:
        label(x, 176, title, 26, "start")
        label(x + (63 if language == "zh" else 98), 175, note, 18, "start", MUTED)
    box(60, 232, 122, 56, "#fff1c8", "用户甲")
    box(60, 350, 122, 56, "#fff1c8", "用户乙")
    path("M182 260H222V222H267", True)
    path("M222 260V300H267", True)
    path("M182 378H267", True)
    for y, name, turns in [
        (222, "主会话 A", ["A1  当前轮", "A2  排队"]),
        (300, "子会话 B", ["B1  当前轮"]),
        (378, "主会话 C", ["C1  当前轮", "C2  排队", "C3  定时任务"]),
    ]:
        selected = name.endswith("C")
        box(274, y - 28, 198, 56, "#eee9ff" if selected else PAPER, name)
        arrow(472, y, 68)
        for i, turn in enumerate(turns):
            x = 548 + i * 204
            if i:
                path(f"M{x - 34} {y}h34", color=LINE)
            box(x, y - 28, 170, 56, LILAC if selected and not i else PAPER, turn,
                stroke=MUTED if i else INK, dash="6 5" if i else "")
    path("M633 406V466", True)

    box(32, 473, 1136, 366, "#fffef8", stroke=LINE)
    box(58, 496, 1084, 54, LILAC, "展开 C1  ·  会话 C 从接管到交回，一直持有 1 个接管名额")
    for x, step in [(220, "第 1 步   准备问题"), (600, "第 2 步   检查权限"), (980, "第 3 步   汇总结果")]:
        box(x - 151, 580, 302, 59, BLUE, step)
    path("M348 736H402V609H442", True)
    path("M511 764V782H798V609H822", True)
    path("M689 764V782")
    for x, request in [(220, "模型请求 1"), (980, "模型请求 2")]:
        path(f"M{x} 639v61", True)
        box(x - 128, 708, 256, 56, MINT, request)
        label(x, 815, "占 1 个模型名额", 21)
    path("M600 639V690M600 690H511V701", True)
    path("M600 690H689V701", True)
    box(521, 653, 158, 35, PAPER, "同一工具批次", stroke=RULE)
    for x, name in [(511, "读取文件 1"), (689, "读取文件 2")]:
        box(x - 79, 708, 158, 56, CORAL, name)
    label(600, 815, "共占 2 个槽，等两份结果", 20)

    # One event loop drives both the agent and the model queues.
    box(32, 873, 746, 229, "#fffef8", stroke=LINE)
    box(800, 873, 368, 229, "#fffef8", stroke=LINE)
    label(405, 917, "会话调度器   ·   共用一个事件循环", 24)
    label(984, 917, "工具调度器   ·   独立事件循环", 22)
    path("M405 944v134", color=RULE)
    for x, color, title, unit, limit in [
        (218, BLUE, "Agent 执行", "每推进一步申请 1 个槽", "全局上限和每用户上限"),
        (592, MINT, "LLM 推理", "每个请求申请 1 个名额", "共享同一额度的用户轮转"),
        (984, CORAL, "工具执行", "每次调用申请 1 个槽", "前台和后台共用工具槽"),
    ]:
        f.highlight(x - 65, 970, 130, color, 15)
        label(x, 973, title, 25)
        label(x, 1020, unit, 22)
        label(x, 1063, limit, 20, color=MUTED)
    f.save("scheduling-granularity-zh.svg")

    f = panel(580, "C1 轮次如何交接资源", "从会话 C 的当前轮看每一步占用的名额。每列表示一个阶段，宽度不代表时长。")
    stages = ["排队", "准备问题", "等模型", "推理", "等恢复", "检查权限", "并行读", "汇总结果", "回答", "结束"]
    left, step = 180, 98
    for i, stage in enumerate(stages):
        x = left + i * step
        if i in (2, 4):
            box(x + 3, 131, step - 6, 349, "#fff1c8", stroke="#e5c078", dash="5 5")
        label(x + step / 2, 167, stage, 20)
        if i:
            f.add(f'<path d="M{x} 184v298" stroke="{RULE}" stroke-width="1.5" stroke-dasharray="4 6"/>')
    for i, resource in enumerate(["接管名额", "Agent 槽", "模型名额", "工具槽"]):
        y = 222 + 70 * i
        label(34, y + 8, resource, 23, "start")
        f.add(f'<path d="M{left} {y}h980" stroke="{RULE}" stroke-width="2" stroke-dasharray="4 6"/>')
    box(left + step + 5, 199, 8 * step - 10, 46, LILAC, "持续持有 1 个接管名额")
    for n, i in enumerate((1, 5, 7), 1):
        box(left + i * step + 5, 269, step - 10, 46, BLUE, f"第 {n} 步")
    for n, i in enumerate((3, 8), 1):
        box(left + i * step + 5, 339, step - 10, 46, MINT, f"请求 {n}")
    for i in range(2):
        box(left + 6 * step + 5 + 46 * i, 409, 41, 46, CORAL, "1")
    arrow(left, 501, step * 10)
    label(34, 508, "执行顺序", 21, "start")
    label(34, 553, "黄色列只保留接管名额，Agent 槽可供其他会话使用。每个色块占 1 个名额，两个并行调用各占 1 个工具槽。", 21, "start")
    f.save("scheduling-handoff-zh.svg")

    f = panel(1100, "名额由谁共享，下一次分给谁？",
              "三个独立示例。紫色表示会话接管，蓝色表示 Agent 步骤，绿色表示模型请求，橙色表示工具调用。")

    def row(top, height, title, note):
        box(32, top, 1136, height, "#fffef8", stroke=LINE)
        label(58, top + 46, title, 27, "start")
        label(58, top + 87, note, 21, "start", MUTED)

    row(130, 315, "01   按用户分接管名额，按步骤分 Agent 槽",
        "接管上限为 6，每人的软份额为 3。甲占 4 个，乙占 1 个。两人都有同级会话排队，剩余名额给乙。")
    for i, (user, state) in enumerate([
        ("甲", "模型推理"), ("甲", "等模型"), ("甲", "执行步骤"),
        ("甲", "等工具"), ("乙", "执行步骤"), ("乙", "执行步骤"),
    ]):
        x = 60 + 183 * i
        box(x, 245, 160, 50, LILAC, f"{user} · 会话 {i + 1}")
        path(f"M{x + 80} 295v18", color=LINE)
        active = state == "执行步骤"
        box(x, 313, 160, 50, BLUE if active else PAPER, state,
            stroke=INK if active else LINE, dash="" if active else "6 5")
    label(60, 414, "接管 6 个会话", 23, "start")
    arrow(246, 406, 57)
    label(326, 414, "只有 3 个会话在执行 Agent 步骤，其余 3 个会话暂时不占 Agent 槽。", 22, "start")

    row(465, 296, "02   按共享额度分组，每次派发一个模型请求",
        "甲和乙共用额度 X。用户间轮转，同一用户的请求按入队顺序派发。额度 Y 可以独立派发，无需等 X 空闲。")
    label(374, 578, "按用户排队", 18, color=MUTED)
    label(905, 578, "派发顺序", 18, color=MUTED)
    for y, group, queued, order in [
        (620, "额度 X", ["甲1", "甲2", "甲3", "乙1", "乙2"], ["甲1", "乙1", "甲2", "乙2", "甲3"]),
        (700, "额度 Y", ["丙1", "丙2"], ["丙1", "丙2"]),
    ]:
        label(60, y + 8, group, 23, "start")
        for i, request in enumerate(queued):
            gap = 16 if request.startswith("乙") else 0
            box(175 + i * 75 + gap, y - 24, 66, 48, TINT_2, request)
        arrow(582, y, 67)
        for i, request in enumerate(order):
            box(677 + i * 96, y - 24, 76, 48, MINT, request)

    row(781, 287, "03   工具按单次调用分槽，前台和后台共用上限",
        "甲的前台批次含两次读取，乙有一个后台任务。共 4 个槽，甲已用 2 个，乙已用 1 个，空出的槽先给乙。")
    label(60, 933, "前台", 22, "start")
    label(60, 1009, "后台", 22, "start")
    box(136, 901, 176, 48, ROSE_TINT, "甲 · 读取 1")
    box(326, 901, 176, 48, ROSE_TINT, "甲 · 读取 2")
    box(136, 977, 176, 48, ROSE_TINT, "乙 · 后台任务")
    path("M502 925H554V963H636", True)
    path("M312 1001H554V963")
    for i, name in enumerate(["甲", "甲", "乙", "乙"]):
        box(666 + i * 122, 939, 108, 48, CORAL, name if i < 3 else "乙 · 后台")
    label(902, 1028, "4 个槽各运行 1 次调用", 20, color=MUTED)
    f.save("scheduling-fairness-zh.svg")


scheduling()
