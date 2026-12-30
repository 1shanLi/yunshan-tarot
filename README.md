# 云山塔罗

中文 · [English](README.en.md)

**在宋人山水里抽一张牌。** 78 张牌面，全部取自唐到明的古画。

**[打开就能玩 →](https://1shanli.github.io/yunshan-tarot/)**

![翻开的三张牌](docs/read.jpg)

写下一件想问的事，洗牌，从牌扇里亲手抽出一张、三张或五张，再一张张翻开。背景是南宋米友仁的《云山图》，翻牌时墨色洇满整张纸，白昼变成黑夜。

| 铺开的牌 | 翻牌的那一刻 | 手机 |
|---|---|---|
| ![牌扇](docs/fan.jpg) | ![翻牌](docs/night.jpg) | ![手机](docs/mobile.jpg) |

## 特点

- **古画牌面**：战车是《文姬归汉图》，死神是罗稚川的《古木寒鸦图》，太阳是《九歌图》里的东君。放大一张牌，能看到画意、作者和馆藏。
- **立体的牌**：牌有厚度、有倒角，洗牌、开扇、抽牌都按真牌的走法来，互不穿过。可以点开翻，也可以按住自己慢慢拨过去。
- **挑牌**：牌扇像水面，隔几秒有一道轻轻的小浪从某处推开，手经过的地方会微微拱起。每次洗牌都重新随机，和牌面无关。没翻开之前，抽出来的牌点一下就能插回去。
- **声音**：古琴《秋风词》的录音，翻过侧面的那一刻落一声鼓。
- **三种牌阵**：单张、三张、五张二选一，可选是否包含逆位。
- **手机可用**：竖屏和横屏各有布局。
- **没有后台**：没有账号、广告和统计。问题和抽牌记录只存在你的浏览器里。

## 运行

不需要安装依赖，也不需要构建。下载后直接用浏览器打开 `index.html`，或者起一个静态服务器：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。

需要支持 WebGL 2 的浏览器才有立体牌和山水；不支持时会自动换成平面版。字体都在 `lib/` 里；只有你自己输入的生僻字会去 Google Fonts 找，连不上时用系统宋体，不影响使用。

## 解读

解读是写好的固定文案：每张牌的正位和逆位各有一句，再按牌阵给出结论和一件现在能做的事。文案都在 [`cards.js`](cards.js) 里，可以直接改。

每句解读都标了一个倾向：顺、阻、转、等。标的是这句话的意思，不是正逆位，所以“最坏的那晚过去了”虽是逆位，也算“转”。三张牌的结论看“现在”到“去向”怎么走，五张二选一的结论直接比较两个选项。改解读时，把后面的倾向一起改掉；结论的句子在 `app.js` 的 `FLOW`、`SIDE` 和 `SAME` 里。

题目用毛笔字，其余的话用宋体，两种字体都只打包了页面用到的字。改文案时如果加了新字，用 [fonttools](https://github.com/fonttools/fonttools) 和完整字体（[马善政毛笔楷书](https://fonts.google.com/specimen/Ma+Shan+Zheng)、[思源宋体](https://fonts.google.com/noto/specimen/Noto+Serif+SC) Medium）重新生成一次：

```bash
cat index.html app.js cards.js stage.js gallery.js > /tmp/chars.txt && pyftsubset MaShanZheng-Regular.ttf --text-file=/tmp/chars.txt --flavor=woff2 --output-file=lib/MaShanZheng-subset.woff2 && pyftsubset NotoSerifSC-Medium.ttf --text-file=/tmp/chars.txt --unicodes=U+20-7E --flavor=woff2 --output-file=lib/NotoSerifSC-subset.woff2
```

代码里还有一个“让 Claude 细读”的入口，只在 claude.ai 的页面环境里出现，自己部署时不会显示。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | 页面结构和样式 |
| `app.js` | 流程、牌的运动、手势、记录 |
| `stage.js` | Three.js 场景、牌的材质、山水和墨 |
| `sound.js` | 琴、鼓、风和牌声 |
| `cards.js` | 牌名、解读文案、画的说明 |
| `gallery.js` | 收藏馆：翻看全部 78 张牌 |
| `ink/` | 牌面、背景和声音素材；`ink/small/` 是收藏馆用的小图（270×450），换过牌面要一起换 |
| `lib/` | three.js 和两种字体 |

## 出处与协议

代码使用 [MIT](LICENSE) 协议，`lib/` 里的第三方文件沿用各自的协议。古画来自克利夫兰艺术博物馆和大都会艺术博物馆的 CC0 藏品，琴曲录音为公共领域，逐件出处见 [CREDITS.md](CREDITS.md)。

牌是随机抽的，用来换个角度想事情，不预测未来。
