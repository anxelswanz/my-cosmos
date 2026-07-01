我要build 一个 my_cosmos Multi-Agent System 这是个 有前端UI的系统

1.前端展示像一个画布，就像当前主流 crewAI, autoGen, chatDev 等多智能体系统，这个系统要吸收2026年年中各个主流agent平台的优点，并在此上面拓展并且做得更好，打造出独一无二的agent系统.

crewAI源码： [crewAI](../../opensource/crewAI/crewAI) 

Openhive源码:  [hive](../../opensource/openhive/hive) 

Multiagent paper:  [README.md](../../opensource/multiagent-paper/MARL-Papers/README.md) 

claude code agent teams 设计理念： [Agent Teams](../claude design/Agent Teams) 

hermes agent 源码:  [hermes-agent](../../../.hermes/hermes-agent) 

chatDev 源码:  [chatDev](../../opensource/multi-agent-open-source/chatDev) 

先仔细完整阅读这些，或者后面实现的时候去阅读，summarize extract各个设计理念，然后问我足够多的问题，来确定大致比较好的设计路线

2.my cosmos 可以配置连接不同的agent，可以配置claude code, 可以配置codex, 可以连接我的 Astraea, 这里是否要搭建相应的 bridge?

3.my cosmos 展示的一个agent就只展示一个圆圈的头像 点击可以在旁边弹出配置popup 小弹窗然后可以配置 agent 选项比如 连接什么agent 用什么 model / api_key / 头像(avatar) / 编辑这个agent 的 personality 等一些配置，每一个Agent有自己的独特的记忆模式。

4.每个agent可以对他说话，agent会自动寻找画布的队友组成一个agent team，然后开始任务，每一次组队队伍都会被保存下来

如果agent没有找到合适的队友那么他可以自动创建队友，写队友的 personality 

5. agent 有自主创建任务模式的autonomy，它可以根据当前任务来自主创建workflow。workflow的agent teams需要展示在画布上，比如有箭头，有图标这种，可以参考excalidraw, 人类用户可以通过prompt来实时修改，然后展示的UI也需要来实时变化。
6. 可以查看所有创建的 agent 和历史agent team，agent team的agent 一定需要evolving



整个UI设计干净简单高级的 minimalism风格



我们先不写代码，先设计，设计文档写在 [my_cosmos](../my_cosmos)  , 设计文档保持简洁，不能让人看的眼花缭乱