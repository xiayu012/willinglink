prompts.txt.gz: 46,296 English prompts, one per line, sampled from DiffusionDB 2M metadata (https://huggingface.co/datasets/poloclub/diffusiondb, CC0), ordered by content hash.
Filter: prompt_nsfw < 0.15, image_nsfw < 0.15, 40-300 characters, deduplicated; then three LLM passes dropped only prompts that name or depict a real, identifiable person, are sexual or nude, sexualise or endanger minors, or are graphic gore. Artist-style references, brands, products and fictional characters are kept on purpose (owner 2026-12-14: the feed is meant to be open, like Twitter).

prompt-prior.txt.gz: one weight per line, aligned with prompts.txt.gz. From all 2M DiffusionDB rows: how many separate times (minutes) the exact prompt was drawn (author kept re-running it) and by how many distinct users (others copied it), times how widely its phrases are used. weight = (1 + 3·ln(sessions) + 5·ln(users)) · (0.3 + mean phrase popularity)². About 39% of draws land on prompts that were re-run or copied.

phrase-users.json.gz: phrase → number of distinct DiffusionDB users who wrote it (phrases used by 2+ users only). Phrases are split the same way as lib/stream/slots/phrases.ts.

Both come from scripts/stream-prior.py (counts) plus the weighting above; they read only the production record (text, user, time), never images.
