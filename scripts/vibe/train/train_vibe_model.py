# Train your own Filmtwine "vibe" model on a free GPU (Google Colab or Kaggle). Run the cells top to bottom.
# It starts from the small open model the site already uses (all-MiniLM-L6-v2) and teaches it what moods mean
# for movies. When it finishes you get a model you can upload to Hugging Face and use on the site for free.

# %% [markdown]
# # Filmtwine vibe model
# 1. In Colab choose Runtime, Change runtime type, GPU (T4). On Kaggle turn on the GPU in Settings.
# 2. Run every cell in order. Training takes about 15 to 30 minutes.
# 3. The last cells export a small browser-ready model and upload it to your Hugging Face account.

# %%
!pip install -q "sentence-transformers>=3.0" "optimum[onnxruntime]" onnxruntime huggingface_hub

# %%
import json, random, urllib.request
random.seed(7)

# The movie list comes from the live site (built from TMDB). Change the address if your site moves.
SITE = "https://filmtwine.vercel.app"
rows = json.load(urllib.request.urlopen(f"{SITE}/vibe/movies.json"))
# row format: [id, title, year, poster, rating, [genre ids], short overview]
movies = [dict(id=r[0], title=r[1], year=r[2], rating=r[4], genres=r[5], overview=r[6]) for r in rows]
print(len(movies), "movies")

# %%
# This must stay exactly the same as src/lib/vibe-text.mjs, because the site builds its index with that text.
GENRE_NAMES = {28:"Action",12:"Adventure",16:"Animation",35:"Comedy",80:"Crime",99:"Documentary",18:"Drama",10751:"Family",14:"Fantasy",36:"History",27:"Horror",10402:"Music",9648:"Mystery",10749:"Romance",878:"Science Fiction",53:"Thriller",10752:"War",37:"Western"}
FEEL = {35:"funny, light, cheerful, feel-good",10751:"warm, gentle, heartwarming, cozy, family",10749:"romantic, tender, warm, emotional",16:"colorful, playful, imaginative",18:"emotional, serious, moving",53:"tense, suspenseful, edge of your seat",27:"scary, dark, frightening, creepy",878:"futuristic, mind-bending, big ideas",12:"exciting, epic, adventurous",9648:"puzzling, mysterious, twisty",14:"magical, dreamlike, wonder",80:"gritty, dark, tense",28:"fast, loud, intense",99:"real, informative",36:"serious, grand, historical",10402:"musical, uplifting",10752:"grim, intense, heavy",37:"dusty, rugged, slow-burning"}

def vibe_text(m):
    ids = m["genres"]
    feel = ", ".join(dict.fromkeys(FEEL[g] for g in ids if g in FEEL))
    names = ", ".join(GENRE_NAMES[g] for g in ids if g in GENRE_NAMES)
    return f'{m["title"]}. Feels {feel}. {names}. {m["overview"]}'[:700]

texts = {m["id"]: vibe_text(m) for m in movies}

# %%
# Moods people type, written several ways, and the genres that fit each one. Add your own lines here: this list is
# what teaches the model what "a warm hug" or "can't sleep" means. More and better phrases make a better model.
MOODS = [
  (["a warm hug on a cold night", "something cozy and comforting", "feel-good movie to cheer me up", "gentle and heartwarming", "wholesome movie for a rainy day", "something sweet that makes me smile"], [35, 10751, 10749]),
  (["scary movie that keeps me awake", "creepy and terrifying", "something spooky for halloween night", "a horror that really scares me", "dark haunted house story", "nightmare fuel"], [27, 53]),
  (["mind-bending movie that twists my brain", "clever plot twists I did not see coming", "something that makes you think for days", "puzzling and cerebral", "reality is not what it seems"], [878, 9648, 53]),
  (["a movie that will make me cry", "emotional and heartbreaking", "sad but beautiful", "tearjerker with a meaningful message", "deeply moving story"], [18, 10749]),
  (["fast and exciting, pure adrenaline", "non-stop action and explosions", "edge of my seat thriller", "heart pounding and intense", "big fight scenes and chases"], [28, 12, 53]),
  (["laugh out loud comedy", "something really funny with friends", "hilarious and silly", "light comedy that does not need thinking", "witty jokes all the way"], [35]),
  (["romantic movie for date night", "a love story that feels real", "sweet romance with a happy ending", "falling in love slowly", "romantic comedy for two"], [10749, 35]),
  (["epic adventure across the world", "grand quest with magic and heroes", "journey to a faraway land", "sweeping fantasy world", "heroes against a great evil"], [12, 14, 28]),
  (["dark and gritty crime story", "gangsters and corrupt cops", "heist with a clever crew", "noir mystery in a rainy city", "moral lines getting blurred"], [80, 53, 18]),
  (["fun for the whole family", "animated movie kids will love", "colorful and playful for children", "family movie night pick", "cute characters and a big heart"], [10751, 16]),
  (["slow and relaxing, calm mood", "quiet thoughtful drama", "peaceful and gentle pace", "something to unwind after a long day"], [18, 10749]),
  (["inspiring true story", "someone beats the odds", "motivating and uplifting biography", "a story of courage and hope"], [18, 36]),
  (["whodunit mystery with a detective", "solving a murder step by step", "clues and suspects and a big reveal"], [9648, 80, 53]),
  (["outer space and the far future", "robots, aliens and technology", "futuristic world with big ideas", "science fiction that feels huge"], [878, 12]),
  (["war story about survival", "soldiers and sacrifice", "tough and heavy historical conflict"], [10752, 36, 18]),
]

# %%
from sentence_transformers import InputExample

examples = []
# (a) Mood sentences paired with films that fit the mood and are well liked.
for phrases, genres in MOODS:
    pool = [m for m in movies if m["rating"] >= 6.5 and any(g in m["genres"] for g in genres)]
    for phrase in phrases:
        for m in random.sample(pool, min(120, len(pool))):
            examples.append(InputExample(texts=[phrase, texts[m["id"]]]))
mood_pairs = len(examples)

# (b) The first sentence of a plot paired with the full description, so plain plot searches keep working.
for m in movies:
    first = m["overview"]
    examples.append(InputExample(texts=[first, texts[m["id"]]]))
random.shuffle(examples)
print(mood_pairs, "mood pairs,", len(examples) - mood_pairs, "plot pairs,", len(examples), "total")

# %%
from sentence_transformers import SentenceTransformer, util

BASE = "sentence-transformers/all-MiniLM-L6-v2"
base = SentenceTransformer(BASE)

TESTS = ["a warm hug on a cold night", "something scary I cannot unsee", "mind-bending with a twist ending", "a good cry on the sofa", "fun for the whole family"]
ids = [m["id"] for m in movies]
titles = {m["id"]: m["title"] for m in movies}

def show(model, label):
    emb = model.encode([texts[i] for i in ids], batch_size=128, convert_to_tensor=True, normalize_embeddings=True, show_progress_bar=False)
    print("\n==", label)
    for q in TESTS:
        scores = util.cos_sim(model.encode(q, convert_to_tensor=True, normalize_embeddings=True), emb)[0]
        top = scores.topk(5).indices.tolist()
        print(f"{q}: " + "; ".join(titles[ids[i]] for i in top))

show(base, "BEFORE training")

# %%
from torch.utils.data import DataLoader
from sentence_transformers import losses

model = SentenceTransformer(BASE)
loader = DataLoader(examples, shuffle=True, batch_size=64)
loss = losses.MultipleNegativesRankingLoss(model)  # other films in the batch act as wrong answers
EPOCHS = 2
model.fit(train_objectives=[(loader, loss)], epochs=EPOCHS, warmup_steps=int(0.1 * len(loader) * EPOCHS), optimizer_params={"lr": 2e-5}, show_progress_bar=True)
model.save("filmtwine-vibe")
show(model, "AFTER training")

# %% [markdown]
# Look at the BEFORE and AFTER lists above. The AFTER lists should fit the mood better. If they look worse, add more
# and clearer lines to MOODS and train again.

# %%
# Export for the browser: an ONNX file reduced to 8-bit numbers (about 23 MB), in the folder layout Transformers.js reads.
!optimum-cli export onnx --model filmtwine-vibe --task feature-extraction filmtwine-onnx
from onnxruntime.quantization import quantize_dynamic, QuantType
import os, shutil
os.makedirs("filmtwine-web/onnx", exist_ok=True)
quantize_dynamic("filmtwine-onnx/model.onnx", "filmtwine-web/onnx/model_quantized.onnx", weight_type=QuantType.QInt8)
for f in ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "vocab.txt"]:
    if os.path.exists(f"filmtwine-onnx/{f}"):
        shutil.copy(f"filmtwine-onnx/{f}", f"filmtwine-web/{f}")
print(os.listdir("filmtwine-web"), os.path.getsize("filmtwine-web/onnx/model_quantized.onnx") // 1_000_000, "MB")

# %%
# Upload to your free Hugging Face account. Create a token with "write" access at huggingface.co/settings/tokens.
from huggingface_hub import login, HfApi
login()  # paste the token when asked
REPO = "YOUR-HF-USERNAME/filmtwine-vibe"   # change YOUR-HF-USERNAME
api = HfApi()
api.create_repo(REPO, exist_ok=True)
api.upload_folder(folder_path="filmtwine-web", repo_id=REPO)
print("Done. Model name for the site:", REPO)
