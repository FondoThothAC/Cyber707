#!/usr/bin/env python3
"""Generate offline Colombian (es-CO) and Mexican (es-MX) neural voice clips for GTA I - Cali.

Requires `edge-tts` and `ffmpeg` on PATH. Outputs mono 24 kHz 48 kbps loudness-normalized
MP3 files into public/audio/voices/.
"""

import asyncio
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "voices"

# Short, punchy Caleño & Chilango lines matching src/config/localeEs.ts & localeCity.ts
CLIPS: list[tuple[str, str, str, str, str]] = [
    # (clip_id, voice, rate, pitch, text)
    # Valeria (es-CO-SalomeNeural)
    ("m1Intro", "es-CO-SalomeNeural", "+6%", "+2Hz", "¡Quiubo ve! Agarrá el vinilo en la Torre y volá."),
    ("m1Alarm", "es-CO-SalomeNeural", "+8%", "+2Hz", "¡Saltó la alarma! ¡A la nave, parce!"),
    ("m3Intro", "es-CO-SalomeNeural", "+6%", "+2Hz", "¡A calentar llanta, ve! En este pique solo sirve llegar primero."),
    ("m3Passed", "es-CO-SalomeNeural", "+6%", "+2Hz", "¡Coronamos el pique, oís! Nadie nos gana en Cali."),
    ("m2Ramp", "es-CO-SalomeNeural", "+7%", "+2Hz", "¡Qué nota de salto, ve! Dale pa' Cristo Rey."),
    ("m2Passed", "es-CO-SalomeNeural", "+5%", "+2Hz", "¡Mirá esa vista, parce! Toda Cali a nuestros pies."),
    ("m5Intro", "es-CO-SalomeNeural", "+6%", "+2Hz", "Armá el prompt: Rol, Contexto, Tarea y Formato. ¡Hágale pues!"),
    ("m5Bank", "es-CO-SalomeNeural", "+6%", "+2Hz", "¡Prompt listo, ve! Entrégalo a pie en el Banco Sucursal IA."),
    ("m5Passed", "es-CO-SalomeNeural", "+5%", "+2Hz", "¡Abrió la bóveda! Así se le pide a Clod."),
    ("freeRoamIntro", "es-CO-SalomeNeural", "+4%", "+1Hz", "¡Relajate, oís! Toda la Sucursal del Cielo es tuya."),
    ("freeRoamTourPassed", "es-CO-SalomeNeural", "+6%", "+2Hz", "¡Coronaste toda Cali, parce! Reto superado."),
    # Mateo (es-CO-GonzaloNeural)
    ("m1Passed", "es-CO-GonzaloNeural", "+6%", "+0Hz", "¡Coronamos, parce! Perdimos a la tomba."),
    ("m2Launch", "es-CO-GonzaloNeural", "+6%", "+0Hz", "¡Reloj andando, oís! Derrapá, saltá la rampa y subí a Cristo Rey."),
    ("m3Ambush", "es-CO-GonzaloNeural", "+7%", "+0Hz", "¡Pilas, ve! La tomba cerró Granada, ¡písalo!"),
    ("payNSpray", "es-CO-GonzaloNeural", "+6%", "+0Hz", "¡Cero estrellas, hágale pues!"),
    ("policeStop", "es-CO-GonzaloNeural", "+7%", "-2Hz", "¡Alto ahí, Policía Nacional! ¡Orille el carro!"),
    ("pedFlee", "es-CO-GonzaloNeural", "+8%", "+1Hz", "¡Oís ve, cuidado!"),
    # CDMX Contact (es-MX-JorgeNeural)
    ("cdmxIntro", "es-MX-JorgeNeural", "+5%", "+0Hz", "¡Qué onda! Tírate un derrape en el Ángel y salta Reforma."),
    ("cdmxPolice", "es-MX-JorgeNeural", "+7%", "+0Hz", "¡Órale, ya cayó la tira! Escapa por Zona Rosa."),
    ("cdmxPassed", "es-MX-JorgeNeural", "+5%", "+0Hz", "¡Eso es todo, carnal! La Glorieta del Ángel ya es tuya."),
]


async def synthesize_clip(
    clip_id: str,
    voice: str,
    rate: str,
    pitch: str,
    text: str,
    tmp_dir: Path,
) -> None:
    raw_mp3 = tmp_dir / f"{clip_id}.raw.mp3"
    out_mp3 = OUTPUT_DIR / f"{clip_id}.mp3"
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await communicate.save(str(raw_mp3))

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(raw_mp3),
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-b:a",
            "48k",
            str(out_mp3),
        ],
        check=True,
    )


async def main() -> None:
    if not shutil.which("ffmpeg"):
        print("Error: ffmpeg is required on PATH", file=sys.stderr)
        sys.exit(1)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for clip in CLIPS:
            await synthesize_clip(*clip, tmp_dir=tmp_dir)
            size_kb = (OUTPUT_DIR / f"{clip[0]}.mp3").stat().st_size / 1024
            print(f"Generated {clip[0]}.mp3 ({size_kb:.1f} KB) [{clip[1]}]")

    total_kb = sum(p.stat().st_size for p in OUTPUT_DIR.glob("*.mp3")) / 1024
    print(f"Total voice pack size: {total_kb:.1f} KB across {len(CLIPS)} clips.")


if __name__ == "__main__":
    asyncio.run(main())
