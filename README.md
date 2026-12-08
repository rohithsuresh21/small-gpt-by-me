<div align="center">

<img width="100%" alt="Small GPT" src="https://capsule-render.vercel.app/api?type=waving&color=0:1a1438,100:c0392b&height=220&section=header&text=Small%20GPT&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=36&desc=A%20character-level%20transformer%20written%20and%20trained%20from%20scratch&descSize=17&descAlignY=58"/>

<img alt="It learned English one letter at a time / 10.8M parameters, trained on Shakespeare / Runs entirely in your browser" src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=20&pause=900&color=c0392b&center=true&vCenter=true&width=700&lines=It+learned+English+one+letter+at+a+time;10.8M+parameters%2C+trained+on+Shakespeare;Runs+entirely+in+your+browser"/>

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white) ![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white) ![ONNX Runtime](https://img.shields.io/badge/ONNX%20Runtime-005CED?style=for-the-badge&logo=onnx&logoColor=white)

### [🚀 Open the live demo](https://small-gpt-showcase.vercel.app)

<a href="https://small-gpt-showcase.vercel.app"><img width="92%" alt="Screenshot of the Small GPT web demo" src="docs/showcase/hero.jpg"/></a>

</div>

---

## ✨ What it does

A decoder-only transformer that learns the style of Shakespeare, one character at a time. The web demo runs it on your own machine and shows the odds of each next letter.

| | Feature | Detail |
|:-:|---|---|
| 🧠 | **From scratch** | Tokenizer, attention blocks and training loop |
| 🎛️ | **Playable** | Choose the opening words, boldness and length |
| 🔒 | **Private** | Nothing you type leaves the browser |

## 🧭 How it works

```mermaid
flowchart LR
  A[Last 256 characters] --> B[Token + position embeddings]
  B --> C[6 blocks, 6 attention heads each]
  C --> D[Scores for 65 symbols]
  D --> E[Sample next character]
  E --> A
```

Attention is **causal**: each position can only look at itself and earlier characters. Without that mask the model would see the very letter it is being trained to predict. Attention compares every position with every earlier one, so its cost grows roughly with the square of the context length.

## 🗂️ Project layout

| File | What is in it |
|---|---|
| `main.py` | Tokenizer, transformer blocks and the API |
| `train.py` | Training loop with train and validation loss |
| `generate.py` | Text generation from `model.pt` |
| `config.py` | Model and training settings |
| `utils.py` | Data loading, batches and loss estimates |
| `web/` | The in-browser demo |

## 📊 Numbers

| Parameters | Context | Embedding | Held-out loss |
|:-:|:-:|:-:|:-:|
| **10.8M** | **256** | **384** | **1.50** nats/char |

## ⚡ Run it

```bash
git clone https://github.com/rohithsuresh21/small-gpt-by-me.git
cd small-gpt-by-me
pip install -r requirements.txt

python generate.py   # write 1,000 characters with the saved weights
python main.py       # start the API on port 5000
python train.py      # train again (a GPU is recommended; this overwrites model.pt)
```

## 🔍 Good to know

- It copies the shape of a play well and the sense of one poorly.
- The web weights are compressed to 8-bit. The web demo code is in `web/`.

📚 The earlier, longer notes are in [docs/README_original.md](docs/README_original.md).

---

<div align="center">

Built by **[Rohith M S](https://github.com/rohithsuresh21)** · IIT Indore

<img width="100%" alt="" src="https://capsule-render.vercel.app/api?type=waving&color=0:c0392b,100:1a1438&height=100&section=footer"/>

</div>
