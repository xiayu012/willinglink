prompts.txt.gz: 60,000 English prompts, one per line, sampled from DiffusionDB 2M metadata (https://huggingface.co/datasets/poloclub/diffusiondb, CC0).
Filter: prompt_nsfw < 0.15, image_nsfw < 0.15, 40-300 characters, deduplicated, then ordered by content hash.
