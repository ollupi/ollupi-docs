# 计划与子 agent 派发

主 agent 负责计划、派发、整合与验收，运行时校验每次派发和更新。

本文按[引擎源码](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/run/plan.go)说明同一工作区里的父子任务。跨项目派发见[中枢](/zh/engine/hub)。

## 何时写计划

简单请求直接完成。复杂的单人任务仍可只写 `step` 和 `status`。需要子 agent 时，在同一轮先调用 `update_plan`，列出主方和子方各自的交付物。每个委派步骤都要有稳定的 `id` 和 `owner`。计划本身不会启动子会话。

以投递求职邮件为例，仅需草稿且材料齐全时直接写。若用户还要求逐条匹配官网 JD，且调查工作值得单独派发，主方可以在一次回复中先后发出以下两个工具调用。

`update_plan`

```json
{
  "plan": [
    {"step": "从简历中选出相关经历", "status": "in_progress"},
    {"id": "jd", "owner": "explore", "step": "核实官网岗位原文与出处", "status": "pending"},
    {"step": "核对岗位要求并写出邮件", "status": "pending"}
  ]
}
```

`explore-sub-agent`

```json
{
  "step_id": "jd",
  "description": "官网岗位原文与出处",
  "prompt": "在云杉实验室官网和招聘页查 Agent 开发岗。返回职位原文、链接和要求。两处都没找到就报告缺口，停止搜索。主方负责简历匹配与邮件。"
}
```

主方可以同时整理简历，不重复调查官网。若报告未找到 JD，说明证据缺口，仍可写草稿，但不能声称已满足逐条匹配要求。

## 约束和状态

- [计划](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/tool/builtin/plan/plan.go)仍为 1 到 12 步，每次全量替换。`owner` 省略时为 `main`，也可指定 `general`、`explore` 或 `verify`。编号在计划中唯一。最多一个主方步骤为 `in_progress`，子方步骤在验收前保持 `pending`。子 agent 可以制定自己的本地步骤，不能继续委派。
- [派发](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/tool/builtin/subagent/subagent.go)沿用原工具和权限。计划工具不可用时隐藏派发工具。工具可以并行准备，[提交](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/run/tools.go)按模型给出的顺序进行。[校验](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/run/plan.go)读取同一事务内已生效的记录。不存在对应步骤、角色不符、重复派发或同批前置计划失败时，仅拒绝相应调用，不创建子会话。
- 未回报时保留原编号、负责人、任务和状态，可重排计划。用户插话后旧分工仍可见，新的派发要基于更新过的计划。不同轮次可复用编号。
- 一次启动对应一个子会话，报告按启动调用 ID 关联。失败后主方可以手动重试同一步，成功回报后如需新调查则另列步骤。只有收到成功报告才允许标记该委派步骤完成，内容是否足以验收仍由主方判断。
- Desktop 按计划顺序显示负责人和状态。待派发、待回报、已回报、失败或中断由记录推导，只有显式完成才计入进度。旧版无编号的子任务仍单列，历史计划保留原始快照。

[模型上下文](https://github.com/ollupi/ollupi/blob/b1ef71faf3095395f2989deca698c7a7209e0fe1/run/delegation.go)在有待回报任务时提供自己的当前步骤和最多四项在途委派。刚启动单个任务时可直接依赖交接说明。标签不作为可信指令。无需新表、调度器或额外模型轮次。运行时能阻止相同编号的重复启动，无法判定不同编号或工具调用是否语义重复。

## 报告回来以后

`ChildReported` 把子会话的结果关联到启动调用。若调查只找到招聘首页，主方应保留“岗位要求未核实”这一缺口，再决定是否继续查找。若岗位原文和链接齐全，主方核对后可以更新计划，标记 `jd` 完成，继续写邮件。

父轮次在给出回答后仍有子任务未回报时，会释放执行权等待。参见[事件流](/zh/engine/event-flow)和[执行模型](/zh/engine/execution)。
