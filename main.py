from flask import Flask, request, render_template
import random  # ランダムデータ作成のためのライブラリ
from datetime import datetime  # 日付を扱うためのライブラリ

app = Flask(__name__)


# 1. プロジェクトのトップ（じゃんけんアプリや、課題のアプリへのリンクを配置するだけ）
@app.route("/")
def index():
    return render_template("index.html")


# 2. じゃんけんアプリの入力フォーム
@app.route("/janken")
def janken():
    # じゃんけんの入力画面のテンプレートを呼び出し
    return render_template("janken_form.html")


# 3. じゃんけんデータ送信先とじゃんけん結果表示画面
@app.route("/janken/play", methods=["POST"])
def janken_play():

    # <input type="text" id="your_name" name="name">
    name = request.form.get("name")
    if not name:
        name = "名無しさん"

    # <input type="radio" id="hand_rock" value="rock" name="hand">
    # <input type="radio" id="hand_scissor" value="scissor" name="hand">
    # <input type="radio" id="hand_paper" value="paper" name="hand">
    hand = request.form.get("hand", None)

    # リストの中からランダムに選ぶ
    cpu = random.choice(["rock", "scissor", "paper"])

    # settai_modeの時上書きする
    settai_mode = request.form.get("settai_mode", None)
    if settai_mode:
        if hand == "rock":
            cpu = "scissor"
        elif hand == "scissor":
            cpu = "paper"
        elif hand == "paper":
            cpu = "rock"
        else:
            hand = "rock"
            cpu = "scissor"

    # じゃんけん処理
    player_win = False
    if hand == cpu:
        result_message = "あいこ"
    else:
        if hand == "rock":
            if cpu == "scissor":
                result_message = "{}の勝ち".format(name)
                player_win = True
            else:
                result_message = "{}の負け".format(name)
        elif hand == "scissor":
            if cpu == "paper":
                result_message = "{}の勝ち".format(name)
                player_win = True
            else:
                result_message = "{}の負け".format(name)
        elif hand == "paper":
            if cpu == "rock":
                result_message = "{}の勝ち".format(name)
                player_win = True
            else:
                result_message = "{}の負け".format(name)
        else:
            result_message = "後出しはダメです。"

    # 渡したいデータを先に定義しておいてもいいし、テンプレートを先に作っておいても良い
    return render_template("janken_play.html", result_message=result_message, name=name, hand=hand, cpu=cpu, player_win=player_win)


# 占いアプリフォーム
@app.route("/uranai")
def uranai():
    # 占いアプリの入力画面のテンプレートを呼び出し
    return render_template("uranai_form.html")


# 占い結果（1〜5）ごとの運勢名とメッセージ
URANAI_RESULTS = {
    5: ("大吉", "最高の一日になります！何事もうまくいくでしょう。"),
    4: ("中吉", "良いことがありそうです。積極的に行動しましょう。"),
    3: ("吉", "平穏な一日です。いつも通りのペースを大切に。"),
    2: ("小吉", "少し注意が必要な日です。忘れ物に気をつけましょう。"),
    1: ("凶", "今日は無理をせず、ゆっくり休むのが吉です。"),
}
URANAI_ERROR_MESSAGE = "入力不備で占えませんでした"
BLOOD_TYPES = ["A", "B", "O", "AB"]


# 占いアプリデータ送信先と占い結果表示画面
@app.route("/uranai/play", methods=["POST"])
def uranai_play():

    # <input type="text" id="your_name" name="name">（前後の空白は除去して判定）
    name = request.form.get("name", "").strip()

    # <input type="date" id="birthday" name="birthday"> → "2005-04-01" のような文字列
    birthday_str = request.form.get("birthday", "").strip()

    # 血液型はラッキーカラー用のおまけ。「わからない」(idk) ならランダムに決める
    blood = request.form.get("blood", "idk")
    if blood not in BLOOD_TYPES:
        blood = random.choice(BLOOD_TYPES)

    # 生年月日を yyyyMMdd の整数にする（未入力・日付にならない場合は ValueError）
    try:
        birth_int = int(datetime.strptime(birthday_str, "%Y-%m-%d").strftime("%Y%m%d"))
    except ValueError:
        birth_int = None

    # 入力不備（名前が未入力・生年月日が未入力・日付に変換できない）の場合は結果1
    if not name or birth_int is None:
        return render_template(
            "uranai_play.html",
            is_error=True,
            name=name,
            rank=1,
            message=URANAI_ERROR_MESSAGE,
        )

    # 仕様の計算式で占い結果（1〜5）を求める
    today_int = int(datetime.now().strftime("%Y%m%d"))
    results_table = [5, 1, 3, 2, 4]
    diff = abs(today_int - birth_int)
    index = (diff * len(name)) % 5
    rank = results_table[index]
    fortune, message = URANAI_RESULTS[rank]

    # ラッキーカラー（JS側で計算）のシード：名前・生年月日・血液型・今日の日付
    seed = "{}_{}_{}_{}".format(birthday_str, name, blood, today_int)

    return render_template(
        "uranai_play.html",
        is_error=False,
        name=name,
        rank=rank,
        fortune=fortune,
        message=message,
        blood=blood,
        seed=seed,
        today_int=today_int,
        birth_int=birth_int,
        diff=diff,
        name_len=len(name),
        index=index,
    )


if __name__ == "__main__":
    # portは適宜書き換えてください
    app.run(host="0.0.0.0", port=8888, debug=True)
