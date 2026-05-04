# Android Studio 5 分钟执行清单

## 目标

把当前项目在你的电脑上用 Android Studio 跑起来，先做到：

- 能打开工程
- 能完成 Gradle sync
- 能在模拟器或真机启动
- 能走通核心页面

---

## 第 1 步：打开工程

在 Android Studio 里选择：

- `Open`
- 打开项目里的 `android` 文件夹

也就是打开这个目录对应的工程：

- `ventus-ultra-pos-v2.0/android`

不要打开单独的 `app` 目录。

---

## 第 2 步：等待同步

打开后先等 Android Studio 自动执行：

- Gradle Sync

如果弹出下载提示：

- 允许下载
- 等待完成

如果提示安装 Android SDK / Build Tools：

- 直接安装默认推荐项

---

## 第 3 步：确认运行目标

选择其中一种：

- Android 模拟器
- 已连接的 Android 真机

如果用真机：

- 打开开发者模式
- 打开 USB 调试
- 连接电脑

---

## 第 4 步：直接运行

在 Android Studio 顶部确认：

- Run Configuration = `app`

然后点击：

- `Run`

第一次运行会比较久，属于正常情况。

---

## 第 5 步：启动后先检查这 6 件事

App 打开后先不要乱点，按顺序检查：

1. 能正常进入首页
2. 页面没有白屏
3. 菜单能切换
4. `POS` 页面能打开
5. `ROOM` 页面能打开
6. `库存 / 盘点 / 采购补货` 页面能打开

---

## 第 6 步：做最小业务验证

至少验证一次下面这些路径：

1. 打开首页
2. 进入 `POS`
3. 进入 `ROOM`
4. 进入库存相关页面
5. 查看盘点流程入口
6. 查看采购 / 补货入口

如果这几步都能打开，说明：

- Android 容器可运行
- Web 资源已正确打进 Android 壳
- 这版已经具备装机试跑基础

---

## 常见问题处理

### 1. 卡在 Gradle Sync

先做这几件事：

- 多等几分钟
- 检查网络
- 接受 Android Studio 的下载提示
- 不要中途关闭 Android Studio

### 2. 打开后白屏

回到项目根目录先执行：

```bash
npm run build
npm run android:sync
```

然后回 Android Studio：

- `Sync Project with Gradle Files`
- 再重新运行

### 3. 图标或页面资源没更新

先执行：

```bash
npm run build
npm run android:sync
```

然后：

- 卸载设备上的旧 App
- 重新安装运行

### 4. 真机连不上

检查：

- USB 调试是否开启
- 数据线是否可传输
- 手机上是否弹出授权提示

---

## 最终判断标准

满足下面 4 条，就算这一步成功：

- Android Studio 工程能打开
- Gradle Sync 成功
- App 能在模拟器或真机启动
- 首页、POS、ROOM、库存相关页面能打开

---

## 跑起来后下一步

如果已经跑起来，下一步就不要继续改功能了，直接进入：

1. 单店试跑
2. 记录阻塞问题
3. 只修 P0 / P1
4. 准备正式上线
