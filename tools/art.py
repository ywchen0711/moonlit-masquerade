"""Paints the game's pictures on this machine's GPU with an open model (Animagine XL 4.0, through diffusers):
the opera masks, the court cards (J, Q, K of each suit), the card back, the talismans and the backdrop.
Each mask is cut out (rembg) onto a transparent background.

    C:/sdenv/Scripts/python tools/art.py [names] [--force] [--seed N]   -> img/<name>.webp
names: mask ids (see js/data.js), court cards like K_H, Q_S, J_C, 'back', 'table', 'title', tal ids
"""
import os, sys, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = 'C:/sdmodels'
OUT = os.path.join(ROOT, 'img')

STYLE = 'qing dynasty court album painting, gongbi, fine ink outlines, flat mineral pigments, aged silk, masterpiece, high score'
NEG = ('text, watermark, signature, seal, calligraphy, logo, frame, border, lowres, worst quality, low quality, blurry, '
       'jpeg artifacts, photo, 3d, western, modern, anime, manga, glossy, ornate background, pattern background')

COLOR_WORDS = [  # rough names for the masks' colours
    ((200, 55, 45), 'vermilion red'), ((242, 193, 78), 'gold'), ((243, 239, 228), 'white'), ((63, 157, 119), 'jade green'),
    ((143, 198, 232), 'pale blue'), ((42, 77, 122), 'indigo'), ((138, 43, 43), 'dark crimson'), ((63, 143, 111), 'green'),
    ((217, 138, 43), 'orange'), ((122, 31, 43), 'maroon'), ((215, 230, 208), 'pale green'), ((36, 120, 90), 'deep green'),
    ((244, 211, 208), 'pink'), ((201, 211, 230), 'silver blue'), ((31, 43, 77), 'navy'), ((232, 163, 58), 'amber'),
    ((166, 124, 82), 'brown'), ((58, 42, 26), 'dark brown'), ((185, 166, 224), 'lavender'), ((75, 42, 122), 'purple'),
    ((125, 90, 60), 'bronze'), ((246, 216, 168), 'peach'), ((224, 89, 42), 'red orange'), ((231, 160, 160), 'rose'),
    ((42, 42, 42), 'black'), ((217, 217, 217), 'silver'), ((107, 107, 58), 'olive'), ((154, 154, 146), 'stone grey'),
    ((58, 58, 74), 'charcoal'), ((159, 195, 217), 'sky blue'), ((90, 74, 58), 'umber'), ((230, 220, 200), 'ivory'),
]


def cname(hexs):
    r, g, b = int(hexs[1:3], 16), int(hexs[3:5], 16), int(hexs[5:7], 16)
    return min(COLOR_WORDS, key=lambda c: sum((a - b) ** 2 for a, b in zip(c[0], (r, g, b))))[1]


def masks():
    src = open(os.path.join(ROOT, 'js', 'data.js'), encoding='utf-8').read()
    pat = r"""M\('([a-z_]+)', \d, \d+, \['(#[0-9a-f]{6})', '(#[0-9a-f]{6})'\], '([^']*)', (?:'([^']*)'|"([^"]*)")"""
    return {i: (a, b, zh, en or en2) for i, a, b, zh, en, en2 in re.findall(pat, src)}


# who each mask's portrait shows (the masks are characters from the opera stage); PALE ones keep a natural face
WHO = {
    'cinnabar': '1man, general, fierce, long black beard, armor', 'jade_scholar': '1man, young scholar, scholar hat, gentle smile',
    'twin_mirror': '1boy, child, twin buns, holding a round mirror', 'drum': '1man, night watchman, stern, short beard, drumsticks',
    'banner': '1man, young warrior, flags on back, pheasant feathers', 'brocade': '1man, merchant, round hat, sly smile',
    'golden_lotus': '1girl, dancer, lotus crown, calm', 'ink_bamboo': '1man, hermit, bamboo hat, thin beard',
    'red_plum': '1girl, plum blossom hairpins, proud', 'cold_pine': '1man, old general, white beard, cold eyes, snow',
    'lion': '1man, lion dancer, wild mane, roaring, open mouth', 'abacus': '1man, old accountant, round glasses, white beard',
    'odd_immortal': '1man, taoist immortal, odd smile, peach', 'bell_keeper': '1man, bald monk, holding a bronze bell',
    'lantern_child': '1boy, child, holding a red lantern, happy', 'drunk': '1man, drunk sage, red nose, wine gourd, laughing',
    'iron_judge': '1man, judge, black face, crescent moon on forehead, black beard, official hat with wings',
    'lone_star': '1man, lone swordsman, scar, star on forehead', 'fortune_god': '1man, god of wealth, smiling, gold ingot, black beard',
    'miser': '1man, clown role, white patch on nose, holding coins, greedy', 'monk': '1man, bald monk, prayer beads, holding a bowl',
    'last_lantern': '1man, old watchman, holding a lantern, tired', 'echo': '1girl, ghost maiden, long sleeves, sad',
    'drummer': '1boy, child drummer, small drum, grinning', 'emperor_crown': '1man, emperor, golden crown, dragon robe, black beard',
    'moon_maiden': '1girl, moon goddess, white rabbit, pale', 'stone_guardian': '1man, stone guardian, stone skin, cracked face, statue',
    'star_official': '1man, celestial official, star crown, long beard', 'shattered_jade': '1girl, cracked jade face, tears',
    'fox_spirit': '1girl, fox ears, fox spirit, sly smile', 'dice_sprite': '1boy, imp, dice in hand, mischievous, clown role',
    'shadow': '1man, shadow puppet, paper cutout style, silhouette', 'alchemist': '1boy, taoist child, holding an elixir gourd, smoke',
    'scholar': '1man, traveling scholar, book box on back, scholar hat', 'comet': '1man, wild warrior, flaming hair, comet',
    'golden_toad': '1man, fat man, golden toad on shoulder, coins', 'troupe_master': '1man, opera troupe master, mustache, folding fan',
    'nine_tails': '1girl, nine-tailed fox, fox tails, fox ears, seductive', 'rain_master': '1man, rain god, holding a water bowl, clouds',
    'azure_dragon': '1man, dragon king, dragon horns, whiskers', 'night_owl': '1man, owl feather headdress, big round eyes',
    'poet': '1man, wandering poet, wine cup, messy hair, beard',
}
PALE = {'jade_scholar', 'golden_lotus', 'red_plum', 'moon_maiden', 'echo', 'fox_spirit', 'nine_tails', 'scholar', 'poet', 'twin_mirror', 'lantern_child'}


SUITS = {'S': ('navy blue', 'spades'), 'H': ('crimson red', 'hearts'), 'C': ('jade green', 'clubs'), 'D': ('orange gold', 'diamonds')}
ROLES = {
    'K': 'peking opera emperor, golden crown with pearls, long beard, dragon robe, holding a jade tablet, dignified',
    'Q': 'peking opera empress, phoenix crown with pearl tassels, embroidered robe, holding a round silk fan, graceful, closed mouth',
    'J': 'peking opera young warrior, pheasant feather headdress, armor with flags on the back, holding a spear, heroic',
}


def jobs():
    """name -> (prompt, negative, width, height, cut out?)"""
    out = {}
    for mid, (a, b, zh, en) in masks().items():
        who = WHO.get(mid, 'opera general, fierce, long black beard')
        skin = f'{cname(a)} skin, colored skin, ' if mid not in PALE else ''
        out[mid] = (f'{who.split(", ", 1)[0]}, solo, peking opera performer, {who.split(", ", 1)[1]}, {skin}{cname(a)} and {cname(b)} jingju face paint, bold symmetrical face patterns, '
                    f'head and shoulders portrait, front view, plain beige silk background, {STYLE}',
                    NEG + ', multiple people, full body', 896, 1024, 'bust')
    for r, role in ROLES.items():
        for s, (col, _) in SUITS.items():
            out[f'{r}_{s}'] = (f'1person, solo, {role}, {col} robes, upper body, facing viewer, plain cream silk background, {STYLE}',
                               NEG + ', multiple people', 832, 1216, False)
    out['back'] = ('no humans, pattern, full moon among auspicious clouds, gold lines on deep indigo, symmetrical ornament, '
                   'chinese cloud pattern, ' + STYLE, NEG, 832, 1216, False)
    out['table'] = ('no humans, scenery, night market by a river under a full moon, red lanterns, an opera stage in the distance, '
                    'quiet, dark blue night, ' + STYLE, NEG + ', people', 1216, 832, False)
    out['title'] = ('no humans, a large full moon over curling clouds, a peking opera mask floating before the moon, '
                    'night sky, ' + STYLE, NEG + ', person, body', 1024, 1024, False)
    return out


def main():
    import torch
    from PIL import Image
    from diffusers import StableDiffusionXLPipeline, AutoencoderKL
    names = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    seed = int(sys.argv[sys.argv.index('--seed') + 1]) if '--seed' in sys.argv else 3
    if '--seed' in sys.argv: names = [n for n in names if n != str(seed)]
    J = jobs()
    names = names[0].split(',') if names else list(J)
    os.makedirs(OUT, exist_ok=True)
    todo = [n for n in names if force or not os.path.exists(os.path.join(OUT, n + '.webp'))]
    if not todo:
        return
    vae = AutoencoderKL.from_single_file(f'{MODELS}/sdxl-vae-fp16-fix.safetensors', torch_dtype=torch.float16)
    P = StableDiffusionXLPipeline.from_single_file(f'{MODELS}/animagine-xl-4.0-opt.safetensors', vae=vae, torch_dtype=torch.float16)
    P.enable_model_cpu_offload()
    sess = None
    for n in todo:
        prompt, neg, w, h, cut = J[n]
        g = torch.Generator('cuda').manual_seed(seed)
        im = P(prompt=prompt, negative_prompt=neg, width=w, height=h, num_inference_steps=30, guidance_scale=6, generator=g).images[0]
        if cut == 'bust':
            w = int(im.width * 0.86); x = (im.width - w) // 2
            im = im.crop((x, 0, x + w, int(w * 1.12))).resize((336, 376), Image.LANCZOS)
            im.save(os.path.join(OUT, n + '.webp'), quality=86)
        elif cut:
            from rembg import remove, new_session
            sess = sess or new_session('isnet-anime')
            im = remove(im, session=sess)
            im = im.crop(im.getbbox())
            m = max(im.size); sq = Image.new('RGBA', (m, m), (0, 0, 0, 0)); sq.paste(im, ((m - im.width) // 2, (m - im.height) // 2))
            im = sq.resize((384, 384), Image.LANCZOS)
            im.save(os.path.join(OUT, n + '.webp'), quality=88)
        else:
            im.save(os.path.join(OUT, n + '.webp'), quality=86)
        print('painted', n, flush=True)


if __name__ == '__main__':
    main()
