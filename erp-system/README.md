# Youmethaibuy ERP 系统（自建账号版）

基于原《完整项目需求文档》《项目交接清单》《快速开始指南》重新开发。核心区别：**登录鉴权完全自建**（用户名+密码，JWT），账号由管理员在后台手动创建，不依赖任何第三方 OAuth（Manus / Google 等）。

---

## 一、技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS | 单页应用 |
| 后端 | Node.js + Express + TypeScript | REST API |
| 数据库 | SQLite（通过 Drizzle ORM） | 零配置，文件数据库，`server/data/erp.db` |
| 鉴权 | JWT + bcrypt | 无第三方依赖 |
| PDF | PDFKit + Noto Sans（中文/泰文字体已内置） | 发票/收据打印 |

> **数据库说明**：为保证在任何环境（含本沙盒）零配置即可运行，数据库使用 Node.js 内置的 `node:sqlite`模块（无需任何原生编译或网络下载）。生产环境如需要 MySQL，见下方「五、迁移到 MySQL」。

---

## 二、本地运行

### 1. 安装依赖

```bash
cd erp-system/server && npm install
cd ../client && npm install
```

### 2. 配置环境变量

```bash
cd erp-system/server
cp .env.example .env
# 按需修改 .env，尤其是 JWT_SECRET 和 ADMIN_PASSWORD
```

### 3. 初始化管理员账号

```bash
cd erp-system/server
npm run seed
```

会输出初始管理员账号密码（默认 `admin` / `Admin@123456`），**登录后请立即在「用户管理」修改密码**。

### 4. 启动

```bash
# 终端1：后端（默认 http://localhost:4000）
cd erp-system/server && npm run dev

# 终端2：前端（默认 http://localhost:5173，已配置 API 代理）
cd erp-system/client && npm run dev
```

浏览器打开 `http://localhost:5173` 即可登录使用。

---

## 三、账号与权限体系

采用四级角色，登录账号**完全由管理员在系统内创建**，没有自助注册入口：

| 角色 | 权限 |
|---|---|
| `admin` 管理员 | 全部权限，含用户管理、公司设置 |
| `manager` 经理 | 可删除客户/产品/发票（草稿） |
| `staff` 员工 | 日常录入：客户、产品、发票、库存 |
| `viewer` 只读 | 仅查看，不能修改 |

管理员在「用户管理」页面创建账号、设置角色、重置密码、启用/停用账号（停用为软删除，不影响历史单据关联）。

---

## 四、已实现功能（第一期）

- ✅ 自建登录（用户名+密码+JWT）、修改密码
- ✅ 用户管理（管理员创建账号、分配角色、重置密码、停用）
- ✅ 客户管理（增删改查、搜索、VIP/普通/新客户分类）
- ✅ 产品管理（增删改查、SKU、安全库存）
- ✅ 库存管理（入库/出库/手动调整、库存流水、低库存预警）
- ✅ 发票管理（创建/编辑草稿、VAT+WHT 自动计算、状态流转：草稿→待确认→已确认→已收款/已取消）
- ✅ 发票确认自动扣库存，取消自动回滚库存
- ✅ 发票 PDF 导出（Invoice / 税务发票正副本 / 收据正副本，中文+泰文+英文混排）
- ✅ 仪表盘（总收入、发票数、低库存预警、近6个月收入趋势图）
- ✅ 公司设置（Logo/印章上传、银行信息、税率、发票号前缀）

## 五、尚未实现（第二期路线图，供后续开发参考）

原需求文档中的以下模块本次未包含，建议按优先级排期：

1. **设备管理 / 维修工单**（原文档「设备管理」章节）
2. **报表导出**（Excel/CSV 导出销售、库存、利润报表）
3. **多语言界面**（中/泰/英切换，当前仅中文界面，但数据/PDF已支持三语）
4. **应收应付账款（AR/AP）看板**
5. **更细粒度的权限（按模块/按客户分配数据可见范围）**
6. **审计日志查看界面**（后端已记录 `audit_logs` 表，前端暂无展示页）
7. **发票批量操作、批量打印**

---

## 六、迁移到 MySQL（生产环境建议）

当前使用 SQLite 便于零配置运行和演示。数据量增长或需要多实例部署时，建议迁移 MySQL：

1. `npm install mysql2 drizzle-orm`（drizzle-orm 已装，只需加 `mysql2`）
2. 将 `server/src/db/schema.ts` 中的 `sqlite-core` 导入换成 `mysql-core`（字段类型基本一一对应：`text→varchar/text`，`integer→int`，`real→decimal`）
3. 将 `server/src/db/client.ts` 换成 `drizzle-orm/mysql2` 驱动，`DATABASE_URL` 改为 MySQL 连接串
4. 用 `drizzle-kit` 生成迁移文件（`npx drizzle-kit generate`）代替当前的自动建表

如需要，我可以在下一轮继续把这部分迁移代码写好。

---

## 七、部署到 Railway（推荐：无需自己管服务器，最省事）

本项目已配置为**单服务部署**：后端启动后会直接托管前端静态文件，只需部署一个服务、一个网址，不用处理跨域。

### 方式A：通过 GitHub（推荐，之后 git push 自动部署）

1. 把 `erp-system` 这个文件夹推送到你自己的 GitHub 仓库（私有仓库即可）
2. 打开 [railway.app](https://railway.app)，用 GitHub 账号登录
3. New Project → Deploy from GitHub repo → 选择刚才的仓库
4. 项目会自动识别为 Node 应用（因为根目录有 `package.json`）

### 方式B：不用 GitHub，直接从本地上传（Railway CLI）

```bash
npm install -g @railway/cli
cd erp-system
railway login
railway init
railway up
```

### 部署后必须配置的几项

**1. 环境变量**（Railway 项目 → Variables）：

| 变量 | 值 |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | 换成一长串随机字符串（不要用默认值） |
| `ADMIN_USERNAME` | 你想要的管理员用户名 |
| `ADMIN_PASSWORD` | 你想要的管理员初始密码 |
| `DATA_DIR` | `/app/data` |
| `DATABASE_FILE` | `/app/data/erp.db` |

`PORT` 不用设置，Railway 会自动注入。

**2. 持久化磁盘（非常重要，否则每次重新部署数据会丢失）**：
项目 → Settings → Volumes → New Volume，Mount Path 填 `/app/data`。

**3. Node 版本**：项目用到了 Node 内置的 `node:sqlite`，需要 Node 22+。仓库根目录 `package.json` 已声明 `"engines": {"node": ">=22.5.0"}`，Railway 一般会自动识别；如果构建时报 Node 版本过低，就在 Variables 里加一个 `NIXPACKS_NODE_VERSION=22`。

部署成功后 Railway 会给一个 `xxx.up.railway.app` 的网址，**自带 HTTPS**，可以直接用；也可以在 Settings → Domains 绑定你自己的域名。

首次访问后，用你设置的 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登录（这个账号在启动时自动创建，`npm run seed` 已经写进了 `start` 脚本里，每次启动都会检查，账号已存在就跳过，不会重复创建或覆盖密码）。**登录后建议立刻在「用户管理」里把管理员密码改成只有你自己知道的强密码。**

---

## 八、其它部署方式（自己的服务器）

如果之后你们有了自己的 VPS/云服务器，也可以按以下方式部署（不依赖 Railway）：

1. 后端：`npm run build && npm start`（需要 Node.js 22+，因用到内置 `node:sqlite`）
2. 前端已经在 `npm run build` 阶段一并构建，无需单独部署（后端会托管 `client/dist`）
3. 用 Nginx / Caddy 做 HTTPS 反向代理到后端端口（比如 4000）
4. 生产环境务必修改 `.env` 中的 `JWT_SECRET`、`ADMIN_PASSWORD`
5. 建议定期备份 `server/data/` 整个目录（含数据库文件和上传的Logo/印章）

---

## 八、目录结构

```
erp-system/
├── server/                 # 后端
│   ├── src/
│   │   ├── db/              # 数据库 schema、连接、种子脚本
│   │   ├── middleware/       # JWT鉴权、角色权限
│   │   ├── routes/           # 各模块 REST API
│   │   ├── pdf/              # 发票PDF生成
│   │   └── index.ts          # 服务入口
│   ├── assets/fonts/         # 中文/泰文字体（PDF用）
│   └── .env.example
└── client/                 # 前端
    └── src/
        ├── pages/             # 各页面
        ├── components/        # 布局、路由守卫
        ├── context/           # 登录状态
        └── api/               # 请求封装
```
