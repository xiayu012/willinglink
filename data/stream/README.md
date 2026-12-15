prompts.txt.gz: 26,656 English prompts, one per line, ordered by content hash. Source: Midjourney prompts from April 2023 whose author looked at the four-image grid and chose to upscale one (https://huggingface.co/datasets/wanng/midjourney-v5-202304-clean, upscaled_prompts_df.parquet, 445,608 rows, Apache-2.0). Owner 2026-12-15: this replaces the DiffusionDB sample ("go with B, not A").

Filter (scripts/stream-mj-corpus.py): 40-300 characters, English, deduplicated; word lists drop design work (logos, text, posters, product shots, interiors), sexual and gore terms; at most 3 prompts per author; then one LLM pass over 30,000 dropped prompts that name or depict a real, identifiable person, are sexual, put a minor in a sexual or endangered situation, are graphic gore, are design work, or are unintelligible. Artist-style references, brands and fictional characters are kept on purpose (owner 2026-12-14).

prompt-prior.txt.gz: one weight per line, aligned with prompts.txt.gz: 1 = upscaled by its author, 5 = also got emoji reactions from other people (1,720 prompts).

phrase-users.json.gz: phrase -> number of distinct users who wrote it in the 445,608 upscaled prompts (2+ users only).

slots.json.gz: built from prompts.txt.gz by scripts/stream-slots.ts (65 slots, 3,252 phrases).

Only the production record (text, user, upscale, reactions) is read, never images.

places.txt.gz: 1,951 lines from prompts.txt.gz that describe only a place, with no people or animals, picked by scripts/stream-places.py. Used as the new setting when a liked image is redrawn (lib/stream/latent/refs.ts).
