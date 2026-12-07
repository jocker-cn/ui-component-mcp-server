---
name: hsbc-ui-workflows
description: 用户使用 HSBC UI 查看或选择订单、展示经营图表、计算报价，或测试组件上下文、文件和宿主交互时，选择合适的已连接工具并组织后续分析。
---

# HSBC UI 工作流

使用此插件关联的 HSBC UI App 工具完成组件交互。以宿主当前提供的工具名称和参数 schema 为准；下面使用服务端基础名称，宿主可能增加命名空间前缀。工具不可用时说明缺少连接，不声称已打开界面。

## 按用户目标选择工具

| 用户目标 | 工具与关键参数 |
| --- | --- |
| 勾选订单记录 | show_record_picker；可选 records |
| 展示已有订单说明 | show_order_details；必填 message |
| 收入趋势、区域订单、渠道占比 | show_analytics_dashboard；可选 dataset |
| 数量、单价、折扣计算 | show_quote_calculator；quantity、unitPrice、discountPercent |
| 测试上下文同步、草稿、消息和组件状态 | show_context_workbench；可选 note |
| 阅读接入指南、文件交互 | show_document_workbench |
| 查看组件生命周期和宿主能力 | show_host_inspector |
| 获取服务器 UTC 时间 | get_server_time |

直接打开用户要求的组件。用户只问产品说明时，解释能力即可；不要为展示能力而依次调用所有工具。

## 订单选择与分析

records 每行包含 id、customer、status、amount。id 必须唯一，status 为 pending、processing、completed，amount 非负，最多 100 行。保留用户提供的真实记录；用户要求示例或只想体验选择器时，省略 records，说明页面展示示例数据。空数组表示空表。

show_record_picker 的工具结果是组件输入，不等于用户之后勾选的记录。以宿主同步进当前模型上下文的 selectedRecords 或用户明确提供的选择为分析依据。未收到选择时，提示用户在组件中同步选择，或明确告知选中的记录。不要仅凭页面已打开或组件发送通知，就声称模型已知道勾选内容。

收到选择后，按用户要求汇总数量、总金额、状态分布等。仅在用户需要看板、且数据满足看板结构时调用看板；订单记录本身不包含收入趋势的时间字段，不凭空补全真实统计。

show_order_details 只展示传入的 message，不会按订单号查询后台业务数据。

## 经营看板与报价

dataset 包含 trend、regions、channels：
- trend：2 至 24 个 period、revenue 项。
- regions：1 至 12 个 name、orders 项。
- channels：1 至 8 个 name、orders 项。

使用用户提供或明确支持的统计数据。示例体验可省略 dataset，由组件展示带标记的示例数据；不要将示例统计描述为真实经营情况。

报价 quantity 为 1 至 10000 的整数，unitPrice 为 0 至 1000000，discountPercent 为 0 至 100。discountPercent=10 表示减免 10%。采用工具返回的 subtotal、total、currency 和 calculatedAt 解释计算结果。该工具计算 CNY 金额，不提交订单，也不查询市场报价。

## 宿主交互

上下文工作台的同步、发送和保存由用户在界面中点击触发。文档上传、文件库、显示模式等是否可用，以当前宿主能力和实际返回结果为准。组件暂不支持某能力时说明实际限制，不把临时组件状态说成服务端持久化业务记录。

调用后简短说明已经打开的组件或实际结果；继续处理用户同步回来的信息。一次工具成功不能证明所有界面交互都已通过测试。
