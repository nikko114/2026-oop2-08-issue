from flask import Flask, request, render_template
import random  # ランダムデータ作成のためのライブラリ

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


# 占いアプリデータ送信先と占い結果表示画面
@app.route("/uranai/uranau", methods=["POST"])
def uranai_uranau():

    # <input type="text" id="your_name" name="name">
    name = request.form.get("name")
    if not name:
        name = "名無しさん"

    date = request.form.get("date")

    blood = request.form.get("blood")
    if blood == "わからない":
        blood = random.choice(["A", "B", "O", "AB"])

    # 渡したいデータを先に定義しておいてもいいし、テンプレートを先に作っておいても良い
    return render_template("uranai_uranau.html", name=name, date=date, blood=blood)


if __name__ == "__main__":
    # portは適宜書き換えてください
    app.run(host="0.0.0.0", port=8888, debug=True)
