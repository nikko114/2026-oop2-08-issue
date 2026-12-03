// 占い結果（1〜5）はサーバー側（main.py）で仕様の計算式から求める。
// このファイルはおまけ機能の「ラッキーカラー」だけを担当する。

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

/**
 * シード文字列（名前・生年月日・血液型・今日の日付）からラッキーカラーのHEXを作る
 * @param {string} seed - 例: "2005-04-01_愛工太郎_A_20261203"
 * @returns {string} 例: "#4AD66D"
 */
function getLuckyColorHex(seed) {
    const colorHash = generateHash(`${seed}_color`);
    const h = colorHash % 360;
    const s = 65 + ((colorHash >>> 8) % 26);
    const l = 45 + ((colorHash >>> 16) % 21);
    return hslToHex(h, s, l);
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
