/**
 * 文字列から32ビットの符号なしハッシュ値を生成する (FNV-1a)
 */
function generateHash(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

/**
 * HSL値をHEX文字列に変換する
 */
function hslToHex(h, s, l) {
    l /= 100;
    const a = (s * Math.min(l, 1 - l)) / 100;
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

// 運勢ごとのメッセージリスト
const MESSAGES = {
    // 凶：応援メッセージ（5種類）
    kyo: [
        "今日は落ち着いて、じっくり物事をこなそう。",
        "焦りは禁物！いつもより少しだけ慎重に動けば大丈夫。",
        "無理せず深呼吸。自分のペースを大事にする日にしよう。",
        "小さなつまずきも、落ち着いて対処すれば良い経験に変わるよ。",
        "今日は充電デー。美味しいものを食べてゆっくり休もう！",
    ],
    // 大吉：絶賛メッセージ（5種類）
    daikichi: [
        "今日は何をしても良いことばかりかも！？思い切って挑戦しよう！",
        "運気は最高潮！待っていたチャンスが向こうからやってきそう。",
        "直感が冴えわたる一日。迷ったら自分の心の声に従って大正解！",
        "あなたの魅力が最大限に輝く日。周囲からも頼られそう！",
        "何をやってもうまくいく無敵モード！やりたかったことを今すぐ始めよう！",
    ],
    // 吉・小吉・中吉：運勢アップのアクション（8種類）
    normal: [
        "ラッキーカラーのアイテムを身につけると運勢アップかも！？",
        "普段通らない道を選んでみると運勢アップかも！？",
        "デスクや部屋を5分だけ片付けると運勢アップかも！？",
        "いつもより少し丁寧に挨拶をすると運勢アップかも！？",
        "温かい飲み物でホッと一息つくと運勢アップかも！？",
        "しばらく連絡していなかった人にメッセージを送ると運勢アップかも！？",
        "お気に入りの音楽を聴きながら過ごすと運勢アップかも！？",
        "予定より5分だけ早めに行動すると運勢アップかも！？",
    ],
};

/**
 * 生年月日・血液型・日付から占い結果一式を生成する
 * @param {string} birthDate - 生年月日 (例: "2006-05-14")
 * @param {string} bloodType - 血液型 (例: "A", "B", "O", "AB")
 * @param {Date} targetDate - 占う対象の日付 (デフォルトは今日)
 * @returns {{ color: string, fortune: string, message: string }}
 */
function getDailyFortune(birthDate, bloodType, targetDate = new Date()) {
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, "0");
    const day = String(targetDate.getDate()).padStart(2, "0");
    const baseSeed = `${birthDate}_${bloodType.toUpperCase()}_${year}-${month}-${day}`;

    // 1. ラッキーカラーの算出
    const colorHash = generateHash(`${baseSeed}_color`);
    const h = colorHash % 360;
    const s = 65 + ((colorHash >>> 8) % 26);
    const l = 45 + ((colorHash >>> 16) % 21);
    const color = hslToHex(h, s, l);

    // 2. 運勢の算出 (0〜99の確率テーブルで重み付け)
    const fortuneRoll = generateHash(`${baseSeed}_fortune`) % 100;
    let fortune;
    let messagePool;

    if (fortuneRoll < 8) {
        // 0〜7 (8%): 凶
        fortune = "凶";
        messagePool = MESSAGES.kyo;
    } else if (fortuneRoll < 30) {
        // 8〜29 (22%): 小吉
        fortune = "小吉";
        messagePool = MESSAGES.normal;
    } else if (fortuneRoll < 60) {
        // 30〜59 (30%): 吉
        fortune = "吉";
        messagePool = MESSAGES.normal;
    } else if (fortuneRoll < 85) {
        // 60〜84 (25%): 中吉
        fortune = "中吉";
        messagePool = MESSAGES.normal;
    } else {
        // 85〜99 (15%): 大吉
        fortune = "大吉";
        messagePool = MESSAGES.daikichi;
    }

    // 3. メッセージの選出
    const msgHash = generateHash(`${baseSeed}_message`);
    const message = messagePool[msgHash % messagePool.length];

    return { color, fortune, message };
}

/**
 * HEXカラーコード（例: "#4AD66D"）を [R, G, B] に変換する
 */
function hexToRgb(hex) {
    const cleanHex = hex.replace(/^#/, "");
    const num = parseInt(cleanHex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * RGB (0-255) を CIELAB (L*, a*, b*) に変換する
 */
function rgbToLab([r, g, b]) {
    // 1. sRGBのガンマ補正を解除してリニアRGBへ
    const [lr, lg, lb] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    // 2. リニアRGB -> XYZ (D65標準光源で正規化)
    const x = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) / 0.95047;
    const y = (lr * 0.2126729 + lg * 0.7151522 + lb * 0.072175) / 1.0;
    const z = (lr * 0.0193339 + lg * 0.119192 + lb * 0.9503041) / 1.08883;

    // 3. XYZ -> Lab
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(x);
    const fy = f(y);
    const fz = f(z);

    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/**
 * 指定したHEXコードに最も近い色オブジェクトをリストから探す
 * @param {string} targetHex - 基準となるカラーコード (例: "#4AD66D")
 * @param {Array<{romanji: string, kanji: string, hex: string, rgb: number[], hls: number[]}>} colorList - パース済みJSON配列
 * @returns {object | null} 最も近い色のオブジェクト
 */
function findNearestColor(targetHex, colorList) {
    if (!colorList || colorList.length === 0) return null;

    const [tL, ta, tb] = rgbToLab(hexToRgb(targetHex));

    let nearestColor = colorList[0];
    let minDistanceSq = Infinity;

    for (const color of colorList) {
        const [cL, ca, cb] = rgbToLab(color.rgb);

        // Lab空間でのユークリッド距離の2乗（大小比較のみなのでルート計算は省略）
        const distSq = (tL - cL) ** 2 + (ta - ca) ** 2 + (tb - cb) ** 2;

        if (distSq < minDistanceSq) {
            minDistanceSq = distSq;
            nearestColor = color;
        }
    }

    return nearestColor;
}

/**
 * 背景色（RGB配列 または HEX文字列）から、視認性の高い文字色（白 or 黒）を返す
 * @param {string | number[]} bgColor - HEX文字列 (例: "#4AD66D") または [R, G, B]
 * @returns {string} 文字色のHEXコード ("#FFFFFF" または "#222222")
 */
function getContrastTextColor(bgColor) {
    const [r, g, b] = typeof bgColor === "string" ? hexToRgb(bgColor) : bgColor;

    // sRGBをリニアRGBに変換（ガンマ補正解除）
    const [lr, lg, lb] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    // WCAG 相対輝度 (0.0: 真っ黒 〜 1.0: 真っ白)
    const luminance = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;

    // 輝度 0.179 を境に、白と黒でコントラスト比が高い方を選ぶ
    return luminance > 0.179 ? "#222222" : "#FFFFFF";
}
