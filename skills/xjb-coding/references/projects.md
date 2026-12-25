# 项目识别与共享范围

项目是数据与协作边界；任务的 `layer` 是项目内分类，不按标题、语言或任务种类自动拆项目。协调仓可保留跨仓协调任务，独立代码仓按各自项目绑定。

读取、审计和续做不触发初始化、项目创建或模板部署。按 `start_coding.md` §0、§7 核对连接、认证与原状态；只有已授权工作确实缺少项目绑定时才执行下述新建与写入步骤。

1. 续做优先沿用用户已给出的或原断点中的 `project_id` / `task_id` / `session_id`，再核对目标项目 `.auto_coding/project.json`。调用 `project.get` 验证本次实例内可读，已知会话先 `session.restore`；不重新建会话或拆单，不把另一实例同名项目当同一个项目。绑定冲突或权限拒绝先核对来源，不以新建绕过。
2. 未绑定时确定仓库标识 `repository`，不限定 GitHub，按顺序取第一个有的：
   - 用户明确给出的标识（自定义代码平台、无远端的仓库）；
   - 版本管理工具的远端：Git 取 `origin`，只有一个 remote 时取它，多个且无 `origin` 时问用户；其他工具取其默认远端（如 `hg paths default`、`svn info --show-item repos-root-url`）。
   规范化为 `<host>/<命名空间…>/<仓库>`。去协议、用户信息、端口、查询参数、片段与结尾 `.git`，`user@host:path` 形式同样转换。host 转小写，路径保持原大小写与完整层级。标识至少三段，每段非空且不能为 `.` 或 `..`，不含 `@ ? # \ :` 与空白，UTF-8 不超过 512 字节。自定义标识也须满足，首段写来源平台名。本机路径、token 和远端原文不写进服务端项目元数据。
3. 有标识时用 `project.list(repository=标识)` 查完当前账号可见项目的全部页。唯一匹配直接复用，多个匹配让用户选。无匹配只说明当前账号没查到。核对原项目和授权后确需新建才用 `project.create`。取不到标识时不猜、不凭目录名合并，只认已绑定 ID，确需新建时 `repository` 留空。
4. 新建必填 `project_title`，取标识去掉 host 的路径（如 `team/sub/repo`），无标识时取仓库根目录名。标题去首尾空白后须非空且 UTF-8 不超过 128 字节，过长时用可辨认的短标题，保留完整仓库标识。`visibility` 默认取 `private`。`company` 和 `private` 只用于分类。创建者自动成为负责人，普通账号仅能查看自己负责或获授权的项目。需要协作时由平台管理员在项目设置中授权。旧服务可能仍将 `company` 向全员开放，先确认服务端权限规则。绑定后按实际值写入 `.auto_coding/project.json`（不入 git），例如 `{"project_id":"<项目 ID>","repository":"<仓库标识>"}`。仅对声明 `project_id` 的方法传该字段。`task.get`、`session.restore` 等按各自 ID 查询，再从回执核对项目归属。
5. 用 `project.list_members` 核对成员。平台管理员登录 Dashboard，选中单个项目后在「项目设置 → 成员授权」授予或撤销权限。此操作仅限平台管理员。协作选 `member`，维护项目信息选 `owner`，保留最后一名负责人。`project.add_member` 和 `project.remove_member` 属于控制台内部方法，管理员的 API key 也不能调用。负责人不能转授权。升级后保留活跃成员，无成员的旧项目由管理员指定负责人。可读范围包含历史记录，编辑仍遵循记录归属、角色和执行实例要求。
6. 列表调用按 `limit` / `offset` 分页；任务摘要用 `task.list(compact=true)`，需要历史正文时按需 `task.get` / `session.restore`。用户否决或主动终止任务用 `task.cancel(reason=...)`；执行失败才用 `task.fail`，取消不伪装为完成。
