// AI使用量ウィジェット（Scriptable用）
// Muse が更新する usage.json を読み取って表示します。

const DATA_URL = "https://raw.githubusercontent.com/rei0421rei-debug/ai-usage-widget/main/usage.json";

async function loadData() {
  const req = new Request(DATA_URL + "?t=" + Date.now());
  req.timeoutInterval = 10;
  return await req.loadJSON();
}

function barColor(pct) {
  if (pct == null) return new Color("#666666");
  if (pct >= 50) return new Color("#4cd964");
  if (pct >= 25) return new Color("#ffcc00");
  return new Color("#ff3b30");
}

async function buildWidget() {
  const w = new ListWidget();
  w.backgroundColor = new Color("#1c1c1e");
  w.setPadding(12, 14, 12, 14);

  const title = w.addText("AI レート制限");
  title.font = Font.boldSystemFont(13);
  title.textColor = new Color("#ffffff");
  w.addSpacer(8);

  let data;
  try {
    data = await loadData();
  } catch (e) {
    const err = w.addText("データを取得できませんでした");
    err.font = Font.systemFont(11);
    err.textColor = new Color("#ff9f0a");
    return w;
  }

  for (const s of data.services) {
    const row = w.addStack();
    row.layoutHorizontally();
    row.centerAlignContent();

    const name = row.addText(s.name);
    name.font = Font.semiboldSystemFont(12);
    name.textColor = new Color("#ffffff");
    name.lineLimit = 1;
    row.addSpacer();

    const pctText = row.addText(
      s.remaining_percent == null ? "—" : "残り " + s.remaining_percent + "%"
    );
    pctText.font = Font.boldMonospacedSystemFont(12);
    pctText.textColor = barColor(s.remaining_percent);

    // バー
    const barW = 220, barH = 5;
    const dc = new DrawContext();
    dc.size = new Size(barW, barH);
    dc.opaque = false;
    dc.setFillColor(new Color("#3a3a3c"));
    dc.fill(new Path());
    const bgPath = new Path();
    bgPath.addRoundedRect(new Rect(0, 0, barW, barH), 2.5, 2.5);
    dc.addPath(bgPath);
    dc.fillPath();
    if (s.remaining_percent != null) {
      dc.setFillColor(barColor(s.remaining_percent));
      const fgPath = new Path();
      fgPath.addRoundedRect(
        new Rect(0, 0, Math.max(6, barW * s.remaining_percent / 100), barH),
        2.5, 2.5
      );
      dc.addPath(fgPath);
      dc.fillPath();
    }
    const barImg = w.addImage(dc.getImage());
    barImg.imageSize = new Size(barW, barH);

    const sub = w.addText(s.reset_label + (s.note ? "（" + s.note + "）" : ""));
    sub.font = Font.systemFont(9);
    sub.textColor = new Color("#98989f");
    w.addSpacer(7);
  }

  const upd = w.addText("更新: " + String(data.updated_at).replace("T", " ").slice(0, 16));
  upd.font = Font.systemFont(8);
  upd.textColor = new Color("#636366");

  // 30分後に再読み込み
  w.refreshAfterDate = new Date(Date.now() + 1000 * 60 * 30);
  return w;
}

const widget = await buildWidget();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  widget.presentMedium();
}
Script.complete();
