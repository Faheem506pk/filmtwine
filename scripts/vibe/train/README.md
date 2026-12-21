# Train your own Filmtwine vibe model (free)

1. Wait until the live site serves `https://filmtwine.vercel.app/vibe/movies.json` (the movie list built by `scripts/vibe`).
2. Open `train_vibe_model.ipynb` in Google Colab (File, Upload notebook) or Kaggle. Choose a free GPU.
3. Run all cells. Training takes about 15 to 30 minutes. Compare the BEFORE and AFTER lists it prints.
4. The last cell uploads the model to your Hugging Face account as `YOUR-HF-USERNAME/filmtwine-vibe`.
5. In `src/lib/vibe-text.mjs` set `VIBE_MODEL` to that name, then rebuild the index:
   `node scripts/vibe/embed.mjs` and commit `public/vibe`. Visitors then download your model instead of the base one.

The model you train only improves how moods match films. It is not a chat model. Improve it by adding more mood
sentences to the `MOODS` list and training again.
