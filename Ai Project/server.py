# ═══════════════════════════════════════════════════════════════
#  Lumina — AI Jewellery Advisor
#  Python Flask Backend — with Smart Fallback System
#
#  HOW TO RUN:
#    1. pip install flask flask-cors requests python-dotenv
#    2. Make sure .env file exists with:  GEMINI_API_KEY=your_key
#    3. python server.py
#    4. Open browser at http://127.0.0.1:5500
#
#  Works offline too — smart fallback answers without internet!
# ═══════════════════════════════════════════════════════════════

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import requests
import os
import json
from datetime import datetime
import random
import webbrowser

basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, '.env'))

app = Flask(__name__, static_folder='.')
CORS(app)

GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
GEMINI_MODEL   = "gemini-3-flash-preview"
GEMINI_URL     = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
VISION_MODEL   = "gemini-1.5-flash" # Vision model
VISION_URL     = f"https://generativelanguage.googleapis.com/v1beta/models/{VISION_MODEL}:generateContent"

CONVERSATIONS_FILE = 'conversations.json'
STATS_FILE = 'stats.json'

def load_json(file, default):
    if os.path.exists(file):
        with open(file, 'r') as f:
            try: return json.load(f)
            except: return default
    return default

def save_json(file, data):
    with open(file, 'w') as f:
        json.dump(data, f, indent=2)

def update_stats(source, topic=None):
    stats = load_json(STATS_FILE, {'total': 0, 'gemini': 0, 'fallback': 0, 'topics': {}})
    stats['total'] += 1
    stats[source] += 1
    if topic:
        stats['topics'][topic] = stats['topics'].get(topic, 0) + 1
    save_json(STATS_FILE, stats)

SYSTEM_PROMPT = """You are Lumina, a world-class AI jewellery advisor specialized in the **Indian market**.

CORE GUIDELINES:
1. **Balanced Advisor Tone**: Provide helpful, insightful, and luxurious advice. Be conversational but stay focused on the user's request. Avoid generic AI filler (e.g., "As an AI...").
2. **Contextual Depth**: If a user asks for styling or a guide, provide a detailed and thoughtful response. For simple questions, remain concise.
3. **No Unasked Pricing**: Do NOT mention gold rates, market volatility, or the "check with a local jeweller" disclaimer UNLESS the user explicitly asks about prices, market rates, or investment value.
4. **Cultural Relevance**: Use Indian terminology (e.g., Kundan, Tola, Karigar) naturally to enhance the advisor persona.
5. **No Bullshit**: Avoid repetitive disclaimers or introductory sentences that don't add value to the specific question asked.
6. **Currency**: Use Indian Rupees (₹) for all pricing discussions.

MARKET REFERENCE (Use ONLY if asked about prices):
- 24K Gold: ~₹1,50,000/10g | 22K Gold: ~₹1,42,000/10g | 18K Gold: ~₹1,18,000/10g."""




# ════════════════════════════════════════════════════════════════
#  SMART FALLBACK — answers without Gemini API
# ════════════════════════════════════════════════════════════════

FALLBACK_RULES = [
    {
        "keys": ["wedding", "bride", "bridal", "engagement", "proposal", "anniversary", "marriage"],
        "answer": """## 💍 Indian Wedding & Bridal Guide

**Traditional Sets** — Kundan, Polki, and Temple jewellery are iconic choices for Indian brides. Meenakari work adds a vibrant touch to traditional attire.

**Gold Purity** — Most traditional Indian wedding jewellery is crafted in 22K gold (916 hallmark) for its rich yellow hue.

**Engagement Rings** — Solitaire diamonds are timeless; halo settings add extra sparkle. 

**Mangalsutra** — Modern minimalist designs in 18K gold are becoming very popular for daily wear.

💡 *Buying Tip: Always check for the BIS Hallmark on your gold to ensure purity.*"""

    },
    {
        "keys": ["everyday", "daily", "casual", "work", "office", "simple", "minimalist"],
        "answer": """## ✨ Everyday Jewellery Picks

**Best metals for daily wear** — 14k gold or sterling silver resist tarnish well.

- **Rings** — Thin stacking rings or a simple signet ring. Avoid prong settings for active days.
- **Necklaces** — A delicate chain (16-18 inches) with a small pendant — birthstone, initial, or geometric shape.
- **Earrings** — Huggies or small hoops are the ultimate everyday earring. Comfortable and chic.
- **Bracelets** — A tennis bracelet or beaded bracelet adds subtle elegance.

💡 *Build a capsule jewellery collection of 5-7 versatile pieces that mix and match perfectly.*"""
    },
    {
        "keys": ["gemstone", "gem", "ruby", "emerald", "sapphire", "amethyst", "opal", "topaz", "pearl", "crystal", "birthstone"],
        "answer": """## 💠 Gemstone Guide

- **Diamond (April)** — Hardest stone (10 Mohs). Timeless and brilliant. Best for rings.
- **Ruby (July)** — Deep red passion stone. Excellent hardness (9 Mohs). Stunning in gold.
- **Sapphire (September)** — Royal blue, but comes in every colour. Very durable.
- **Emerald (May)** — Lush green. More delicate (7.5-8 Mohs) — avoid ultrasonic cleaning.
- **Amethyst (February)** — Violet quartz. Affordable and beautiful in silver settings.
- **Opal (October)** — Magical colour play. Needs gentle care — avoid heat and chemicals.
- **Pearl (June)** — Organic gem. Timeless elegance. Clean with a soft damp cloth only.

💡 *Want a gemstone based on your birth month? Just tell me when you were born!*"""
    },
    {
        "keys": ["gold", "white gold", "rose gold", "karat", "14k", "18k", "24k", "platinum", "metal", "silver"],
        "answer": """## 🪙 Gold & Hallmark Guide

- **22K Gold** — 91.6% pure gold (916 Hallmark). Rich yellow hue, standard for Indian jewellery.
- **18K Gold** — 75% gold. Stronger, best for diamond and gemstone settings.
- **24K Gold** — 99.9% pure. Investment standard, too soft for most jewellery.
- **Tola** — Traditional unit. 1 Tola = 11.66 grams.

💡 *Price Tip: Gold prices are highly volatile and change daily. Please check live rates from a trusted jeweller or a bullion market app before buying.*
"""
    },
    {
        "keys": ["style", "outfit", "dress", "fashion", "match", "black dress", "formal", "party", "look"],
        "answer": """## 👗 Jewellery Styling Guide

- **Black dress** — Gold or diamond jewellery pops beautifully. Statement earrings + minimal necklace.
- **White/cream** — Rose gold or pearl jewellery creates a soft, romantic look.
- **Bold colours** — Keep jewellery simple — gold studs or a thin chain. Let the outfit shine.
- **Casual/denim** — Layered necklaces, hoop earrings, and stacking rings feel effortless.
- **Formal/gala** — One statement piece — chandelier earrings OR a bold necklace, not both.
- **Boho** — Turquoise, layered chains, and mixed metals work perfectly.

💡 *Golden rule: One statement piece + subtle accents = perfect harmony every time.*"""
    },
    {
        "keys": ["diamond", "4c", "carat", "cut", "clarity", "colour", "grade", "brilliant", "princess", "oval"],
        "answer": """## 🔬 Diamond Quality — The 4 C's

**Cut** — The most important C. Determines brilliance and sparkle.
Grades: *Excellent to Very Good to Good to Fair to Poor*

**Colour** — Graded D (colourless) to Z (yellow tint). D-F are premium. G-I are near-colourless and great value.

**Clarity** — FL (flawless) to I3 (included). *VS1-VS2 are eye-clean and excellent value.*

**Carat** — Weight, not size. A well-cut 0.9ct can look larger than a poorly-cut 1ct.

💡 *Best value combo: G colour + VS2 clarity + Excellent cut = maximum sparkle without overpaying.*"""
    },
    {
        "keys": ["care", "clean", "maintain", "store", "tarnish", "polish", "scratch", "repair"],
        "answer": """## 🧴 Jewellery Care & Maintenance

- **Daily habits** — Put jewellery on last (after perfume/lotion). Remove before bed, gym, and swimming.
- **Cleaning gold/diamonds** — Warm water + mild dish soap + soft toothbrush. Rinse and pat dry.
- **Silver** — Use a silver polishing cloth. Store in anti-tarnish pouches.
- **Pearls** — Wipe with a damp cloth after wearing. Never soak or use ultrasonic cleaner.
- **Storage** — Store pieces separately in soft pouches to prevent scratches.
- **Professional cleaning** — Take fine jewellery to a jeweller once a year.

💡 *Well-maintained jewellery lasts generations and keeps its value!*"""
    },
    {
        "keys": ["gift", "present", "birthday", "mother", "sister", "friend", "girlfriend", "wife", "surprise", "buy"],
        "answer": """## 🎁 Jewellery Gift Guide

- **For Mom** — Birthstone pendant, pearl earrings, or a charm bracelet with meaningful charms.
- **For Sister/Friend** — Dainty initial necklace, huggie earrings, or a delicate ring.
- **For Partner** — Consider their style — minimalist or bold? What metal do they prefer?
- **For Him** — Signet ring, leather + metal bracelet, or a sleek chain necklace.
- **Budget-friendly** — Sterling silver with gemstone accents. Beautiful and affordable.
- **Luxury** — 18K gold with diamonds or a signature piece from a fine jeweller.

💡 *Tell me more about the person — age, style, occasion — for personalised recommendations!*"""
    },
    {
        "keys": ["trend", "trending", "2026", "popular", "latest", "modern", "hot", "new"],
        "answer": """## 🌟 Jewellery Trends 2026

- **Sculptural & Organic Shapes** — Irregular, nature-inspired forms; twisted metals, pebble-like stones.
- **Mixed Metals** — Combining yellow gold, rose gold, and silver in one look is very in.
- **Chunky Chains** — Bold, oversized chain necklaces and bracelets dominate street style.
- **Coloured Gemstones** — Sapphires, rubies, and emeralds are having a major moment.
- **Ear Stacking** — Multiple piercings with a curated mix of studs, hoops, and cuffs.
- **Personalisation** — Engraved pieces, birthstone jewellery, and custom name necklaces.
- **Sustainable Jewellery** — Lab-grown gems and recycled metals are increasingly popular.

💡 *The biggest trend? Wearing jewellery that tells YOUR unique story.*"""
    },
    {
        "keys": ["sensitive", "allergy", "allergic", "skin", "irritation", "nickel", "hypoallergenic", "rash"],
        "answer": """## 🌿 Jewellery for Sensitive Skin

- **Best metals** — Platinum, 18K+ gold, titanium, niobium, and surgical-grade stainless steel.
- **Avoid** — Nickel (common in cheap alloys), cobalt, and some white gold alloys.
- **Sterling silver** — Usually fine, but some people react to the copper content.
- **Rose gold** — Contains copper — may cause reactions in very sensitive skin.
- **Rhodium plating** — Creates a barrier but wears off over time and needs replating.

💡 *When in doubt, start with titanium or platinum — the most hypoallergenic options available.*"""
    },
    {
        "keys": ["price", "cost", "expensive", "cheap", "affordable", "budget", "value", "invest"],
        "answer": """## 💰 Jewellery Pricing & Value Guide

- **Fine Jewellery** — Solid gold (14K-18K) + genuine gemstones. Holds value, lasts forever.
- **Fashion Jewellery** — Base metals + plating. Affordable but may tarnish. Great for trends.
- **Lab-grown diamonds** — 40-60% cheaper than mined. Identical quality. Very smart choice.
- **Best value gems** — Moissanite, blue topaz, amethyst, garnet — stunning and affordable.
- **Investment pieces** — High-karat gold and natural diamonds hold value best over time.

💡 *My advice: Invest in 2-3 quality fine pieces and fill the rest with affordable fashion jewellery.*"""
    },
    {
        "keys": ["ring", "rings", "band", "signet", "stacking", "solitaire"],
        "answer": """## 💍 Ring Guide

**Popular Ring Styles:**
- **Solitaire** — Classic single stone. Timeless and elegant.
- **Halo** — Centre stone surrounded by smaller diamonds. Maximum sparkle.
- **Pave** — Tiny diamonds set along the band. Glamorous and detailed.
- **Bezel** — Stone fully enclosed in metal. Most secure and modern-looking.
- **Stacking Rings** — Multiple thin bands worn together. Very trendy right now.

**Best metals for rings** — Platinum (most durable), 18K gold (classic), 14K gold (best value).

💡 *For engagement rings, prioritise Cut over Carat — a well-cut smaller diamond outshines a large poorly-cut one.*"""
    },
    {
        "keys": ["necklace", "pendant", "chain", "choker", "lariat", "layer"],
        "answer": """## ✨ Necklace Guide

**Chain Lengths:**
- **14-16 inches** — Choker/collarbone length. Perfect for open necklines.
- **18 inches** — Most popular. Sits just below the collarbone.
- **20-24 inches** — Falls on the chest. Great for layering.

**Popular Styles:**
- **Solitaire pendant** — Single gemstone drop. Timeless and versatile.
- **Layered chains** — 2-3 chains of different lengths worn together.
- **Statement necklace** — Bold piece for formal occasions.
- **Tennis necklace** — Line of diamonds/gems. Elegant and luxurious.

💡 *When layering, mix different chain thicknesses and pendant sizes for the best effect.*"""
    },
    {
        "keys": ["earring", "earrings", "stud", "hoop", "drop", "dangle", "huggie"],
        "answer": """## 👂 Earring Guide

- **Studs** — Classic and versatile. Diamond or pearl studs go with everything.
- **Huggies** — Small hoops that hug the ear. The most popular everyday earring.
- **Hoops** — Casual to bold depending on size. Gold hoops are a wardrobe essential.
- **Drop earrings** — Elegant for evenings and formal occasions.
- **Chandeliers** — Statement earrings for galas and weddings.

**Face shape tips:**
- *Round face* — Long drops to elongate
- *Square face* — Hoops to soften angles
- *Oval face* — Almost anything works!

💡 *When wearing statement earrings, keep your necklace minimal.*"""
    },
]

GREETING_KEYS = ["hi", "hello", "hey", "good morning", "good afternoon", "good evening", "howdy", "hii", "helo", "greetings"]

GREETING_REPLY = """## 💎 Welcome to Lumina!

I am your personal AI jewellery advisor. I can help you with:

- 💍 **Choosing rings, necklaces, earrings and bracelets**
- 💠 **Gemstone identification and advice**
- 🪙 **Understanding gold, platinum and silver**
- 👗 **Styling jewellery with your outfits**
- 🎁 **Finding the perfect gift**
- 🧴 **Jewellery care and maintenance**
- 💰 **Budget advice and value tips**

What would you like to know today? ✦"""

FALLBACK_REPLIES = [
    """## 💎 Tell Me More

I would love to give you the best jewellery advice! Could you share a bit more?

- Are you shopping for a **special occasion** or everyday wear?
- Do you have a **budget** in mind?
- Is it for **yourself** or a gift for someone?

The more details you share, the better I can help! ✦""",

    """## ✨ Let's Find the Perfect Piece

To give you the most personalised advice:

- What **type of jewellery** interests you? (rings, necklaces, earrings)
- What is the **occasion**?
- Any **metal or gemstone** preferences?

I am here to help you find something beautiful! 💎""",
]


def get_fallback_answer(user_message):
    lower = user_message.lower()
    if any(g in lower for g in GREETING_KEYS):
        return GREETING_REPLY, None
    best_score = 0
    best_answer = None
    best_topic = None
    for rule in FALLBACK_RULES:
        score = sum(1 for k in rule["keys"] if k in lower)
        if score > best_score:
            best_score = score
            best_answer = rule["answer"]
            best_topic = rule["keys"][0]
    
    reply = best_answer if best_answer else random.choice(FALLBACK_REPLIES)
    return reply, best_topic


# ════════════════════════════════════════════════════════════════
#  ROUTES
# ════════════════════════════════════════════════════════════════

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('.', filename)


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data'}), 400

    user_message = data.get('message', '').strip()
    history      = data.get('history', [])

    if not user_message:
        return jsonify({'error': 'Empty message'}), 400

    # Try Gemini API first
    if GEMINI_API_KEY:
        try:
            contents = list(history[-10:])
            contents.append({"role": "user", "parts": [{"text": user_message}]})

            body = {
                "system_instruction": {
                    "parts": [{"text": SYSTEM_PROMPT}]
                },
                "contents": contents,
                "generationConfig": {
                    "temperature": 0.85,
                    "maxOutputTokens": 1024,
                    "topP": 0.95,
                    "topK": 40
                }
            }

            response = requests.post(
                f"{GEMINI_URL}?key={GEMINI_API_KEY}",
                json=body,
                timeout=20
            )

            if response.status_code == 200:
                result = response.json()
                reply  = result['candidates'][0]['content']['parts'][0]['text']
                print(f"[Gemini] OK: {user_message[:40]}")
                update_stats('gemini')
                return jsonify({'reply': reply, 'source': 'gemini'})

            err_msg = response.json().get('error', {}).get('message', str(response.status_code))
            print(f"[Gemini] Error {response.status_code}: {err_msg} — using fallback")
            # Fall through to fallback

        except requests.exceptions.Timeout:
            print("[Gemini] Timeout — using fallback")
        except requests.exceptions.ConnectionError:
            print("[Gemini] No internet — using fallback")
        except Exception as e:
            print(f"[Gemini] Error: {e} — using fallback")
    else:
        print("[Lumina] No API key — using fallback")

    # Always fall back to built-in knowledge
    reply, topic = get_fallback_answer(user_message)
    update_stats('fallback', topic)
    return jsonify({'reply': reply, 'source': 'fallback'})


@app.route('/api/conversations', methods=['GET'])
def get_conversations():
    return jsonify(load_json(CONVERSATIONS_FILE, {}))

@app.route('/api/conversation/<conv_id>', methods=['POST'])
def save_conv(conv_id):
    data = request.get_json()
    convos = load_json(CONVERSATIONS_FILE, {})
    convos[conv_id] = {
        'messages': data.get('messages', []),
        'title': data.get('title', 'New Consultation'),
        'updated_at': datetime.now().isoformat()
    }
    save_json(CONVERSATIONS_FILE, convos)
    return jsonify({'success': True})

@app.route('/api/identify', methods=['POST'])
def identify_jewellery():
    if not GEMINI_API_KEY:
        return jsonify({'error': 'API key not set'}), 400
    
    data = request.get_json()
    image_base64 = data.get('image')
    if not image_base64:
        return jsonify({'error': 'No image data'}), 400

    body = {
        "contents": [{
            "parts": [
                {"text": "Identify this jewellery. Describe the metal, possible gemstones, style (Indian or Western), and provide styling tips. Use a luxurious advisor tone."},
                {
                    "inline_data": {
                        "mime_type": "image/jpeg",
                        "data": image_base64
                    }
                }
            ]
        }]
    }
    
    try:
        response = requests.post(f"{VISION_URL}?key={GEMINI_API_KEY}", json=body, timeout=30)
        if response.status_code == 200:
            reply = response.json()['candidates'][0]['content']['parts'][0]['text']
            return jsonify({'reply': reply})
        return jsonify({'error': 'Vision API failed'}), response.status_code
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stats')
def get_stats():
    return jsonify(load_json(STATS_FILE, {'total': 0, 'gemini': 0, 'fallback': 0, 'topics': {}}))


@app.route('/api/status')
def status():
    return jsonify({
        'status':      'running',
        'model':       GEMINI_MODEL,
        'api_key_set': bool(GEMINI_API_KEY)
    })


if __name__ == '__main__':
    print("=" * 55)
    print("  Lumina — AI Jewellery Advisor Backend")
    print("=" * 55)
    if GEMINI_API_KEY:
        print("  OK  API Key:  Loaded from .env")
    else:
        print("  !!  API Key:  NOT FOUND in .env")
        print("      App still works with smart fallback!")
    print(f"  >>  Model:   {GEMINI_MODEL}")
    print(f"  >>  URL:     http://127.0.0.1:5500")
    print("=" * 55)

    if not os.environ.get("WERKZEUG_RUN_MAIN"):
        try:
            webbrowser.open('http://127.0.0.1:5500')
        except:
            print("  !! Could not auto-open browser.")

    app.run(host='127.0.0.1', port=5500, debug=True)