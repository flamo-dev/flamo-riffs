# Watercolor · 水彩后处理

项目内可复用的 WebGPU 颜色后处理。入口为同目录下的 `watercolor.ts`，包含完整 WGSL 源码和小型调用封装，使用时只需复制这一个文件。输入可以来自二维合成、图片或三维场景的颜色缓冲。地形、渡口、角色和蒲公英均通过透视相机实时渲染。纸纹与颜料后处理作用于每一帧。

## 在其他项目接入

```ts
import { createWatercolorPass } from './watercolor';

const wash = await createWatercolorPass(device, outputFormat);
wash.configure({ paper: 0.9, edge: 1.0, bands: 8 });

// 在场景颜色渲染后，用同一设备的 encoder 写到另一张颜色纹理。
wash.render(encoder, sceneColorView, outputColorView);

// 卸载时释放此 pass 拥有的资源。
wash.dispose();
```

Flamo 宿主接入见 `flight.ts`，三维渲染与材质合成见 `flight-gpu.ts`。通过 `ctx.createGpuSurface` 借用宿主设备，在 `surface.render` 的回调内传入 `frame.encoder` 与 `frame.color`。需要 WGSL 文本时可以单独导入 `watercolorWGSL`。滤镜不读取场景节点，也不创建自己的 GPU 设备或动画循环。

输入使用可线性采样、显示色域的直通 Alpha RGBA 颜色纹理。示例使用 `rgba8unorm`。场景若输出 HDR 或线性颜色，先做色调映射并转换到显示色。输入和输出使用不同纹理、相同尺寸。色阶作用于亮度，着色后保留原图 Alpha，纸纹在图像像素坐标中保持稳定。

| 设置 | 默认 | 范围 | 画面变化 |
| --- | ---: | ---: | --- |
| strength | 0.92 | 0–1 | 整体混合，0 为输入原色 |
| paper | 0.85 | 0–2 | 纸面纤维与纸白起伏 |
| pigment | 0.88 | 0–2 | 暗色区的颜料沉积和颗粒 |
| edge | 0.82 | 0–2 | 相邻亮度高差处的暗侧积色 |
| bands | 9 | 2–32 | 明暗分阶数，数值低时色块更明显 |
| bleed | 0.60 | 0–2 | 局部取样偏移，模拟湿边 |
| paperScale | 1 | 0.25–4 | 纸纹的物理像素尺度 |
| saturation | 1 | 0–2 | 颜料色度，1 保留原色度 |
| landPalette | 0 | 0–1 | 渡口地表调色的覆盖率 |

每次 `configure` 传入一组覆盖默认值的设置。将 `strength` 设为 0 可以在同一输入上检验原色。其他零值分别关闭对应的效果。

## 渡口的陆地配色

`dandelionLandingPreset` 把 `landPalette` 设为 0.96。此参数范围为 0–1，通用预设默认为 0。参考色来自原片截图中的草坡、岩面与棚顶。着色器按像素明度和颜色在灰橄榄草地、蓝灰岩层和胡桃褐木材之间混色，并保护炉火的暖色。

`wash.configure(dandelionLandingPreset)` 启用此预设。向 `wash.render(encoder, source, output, landMask)` 传入与输入对齐的蒙版纹理，Alpha 决定调色覆盖率。本场景的蒙版由三维几何逐片元写入第二张颜色缓冲的 Alpha 通道，草地、岩石和木材有不同权重。单独处理一张地形素材时可以省略蒙版，输入图的 Alpha 会作为覆盖率。

渡口当前使用 `cliffLandingPreset`，取自参考截图的灰橄榄草坡、青灰岩层与胡桃褐棚顶。用 `wash.configure(cliffLandingPreset)` 可复用这一组水彩参数。`vividLandingPreset` 提供更高饱和度的变体。`flight-cliffs.ts` 生成凸出的岩台、内收的断面、石缝、藤根和苔斑。三维材质把岩纹和草地色块固定在世界坐标里，转动镜头时纹理会随物体移动。物体剪影与折痕由 `flight-gpu.ts` 的深度和法线描边处理。

## 第三人称游览

画板、三维颜色缓冲和水彩输出均为 1920 × 1080，使用 16∶9 透视相机。编辑器封面取自同尺寸的实际渲染帧。

在 Flamo 本地工程中打开 Preview。点击草地或桥面，狐狸会走到落点。再次点击可更换目的地，键盘移动可立即接管。WASD 或方向键移动，按 Shift 快跑，空格跳跃。拖动鼠标水平绕视、垂直俯仰，滚轮调整镜头距离。走到木栈桥尽头，按 E 或点击“登篮”。飞行中可以继续环视，按 E 提前返航；抵达后恢复步行。V 切换轮廓墨线和水彩后处理，R 回到起点。触屏左侧滑动行走，右侧拖动环视，双指调整距离。

地面、分层岩壁、灌木、棚屋、栈桥、狐狸、吊篮和纤毛在同一三维坐标系内。GPU 深度测试负责遮挡，方向光投射阴影，几何法线和相机深度提取墨线，最后由通用水彩 pass 合成。天空使用 ImageGen 生成的 360 度灰蓝水彩云海全景，近处云团位于不同的世界坐标，提供移动视差。场景渲染通过 Flamo WebGPU Surface 回到原生 IMAGE 节点。

音乐在首次点击或移动按键后播放，可使用底部按钮静音或恢复。岛上以拨弦和柔和笛声为主，登篮时响起短促上行钟音，升空后切换为节奏更快的飞行主题，提前返航时有下行终止句。`flight-music.ts` 使用 Web Audio 在本地合成原创配乐。

## 地表手绘材质

`terrain-pigments.ts` 内嵌一张可离线使用的 1254 × 1254 材质图集。左上、右上、左下、右下依次为草皮、板岩、胡桃木和苔石。图集由内置 ImageGen 生成，输入提示如下。

> Create a single game-environment albedo texture atlas, a square filled edge-to-edge with a precise 2 by 2 grid of equal square seamless texture swatches, with no margin, grid line, labels or text. Flat orthographic scan of hand-painted watercolor and gouache on cold press paper, mature traditional environmental illustration, restrained value range and broken dry-brush strokes. All panels even light and tileable, no perspective or objects casting shadows. Upper left: quiet pale grey olive grassland seen straight down, sage olive ochre mottling, delicate occasional small tufts, mixed soft paint blooms and overlapping drybrush. Upper right: richly detailed weathered blue-green grey slate cliff face viewed straight on, thin irregular horizontal mineral layers, deep branching fissures, torn pale lichen, offset tilted stone plates, chipped flake edges, dilute ink. Lower left: timeworn muted umber walnut and ochre timber grain running left to right, long painterly streaks, a few knots. Lower right: creeping dark green moss on grey-green stone ledges seen straight down, clusters of tiny leaves, pale ochre lichen, loose broken-edge pigments. Overall subtle low saturation antique travel sketchbook palette. Avoid orange grass, bright lime, teal cast, large distinct objects, repeating geometric pattern, heavy outlines or cartoony treatment.

`flight-gpu.ts` 将笔触按世界坐标投射到地表，岩面按法线混合两个投影方向。纹理包含六级细节层。着色器根据相邻屏幕像素覆盖的纹理范围选择细节，斜视岩壁和木板时使用各向异性过滤。独立的 `watercolor.ts` 后处理仍可直接用于其他场景。

`flight-fox.ts` 定义狐狸的几何和色块，`flight-navigation.ts` 处理地面拾取与寻路，`flight-scene.ts` 定义岛屿几何，`flight-walk.ts` 定义角色、相机和乘篮状态，`flight-clouds.ts` 定义近云，`flight-art.ts` 存放天空纹理。

## 云隙光与环境光

`flight-light.ts` 生成一张可平铺的云密度图。高空云层沿风向移动，地表沿太阳方向反查同一张图，获得随云隙移动的直射光。草地、板岩、狐狸与吊篮在各自的世界位置接受光照，低空云海也有对应的明暗变化。几何阴影继续由阴影贴图计算。

环境光按表面朝向、离草坡的高度、棚顶覆盖范围和离炉火的距离计算。开阔地有天光和草坡反光，棚边天光减弱，靠近炉边出现暖色。水彩后处理在光照之后执行。
