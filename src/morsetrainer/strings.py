"""All user-facing UI text in one place.

Code asks for text by key: ``t("home.tutvustus")`` or, for messages with
values, ``t("common.progress", percent=42.0)`` (``str.format`` placeholders).

To add a language, copy ``ET`` to a new dict with the same keys, translate the
values and call ``set_language(EN)`` at startup, before the application
modules are imported (a few labels are looked up at import time). Missing keys
fall back to Estonian. See DEVPLAN.md, "Planned: Multi-language support".
"""

from __future__ import annotations

ET: dict[str, str] = {
	# app
	"app.morsekoodi_oppimisprogramm": "Morsekoodi treener",
	# audio settings panel (sandbox)
	"audio.heli_ei_saa_esitada": "Heli ei saa esitada.",
	"audio.helikorgus": "Helikõrgus\n",
	"audio.helisatted_ja_salvestus": "Heli ja salvestamine",
	"audio.heliseadet_ei_leitud_esitamine": "Heliseadet ei leitud. Kuulata ei saa, salvestada saab.",
	"audio.helitugevus": "Helitugevus\n",
	"audio.kehtivad_koigis_harjutustes_kui": "Kehtib kõigis harjutustes. Kui üldkiirus on tähtede kiirusest\nväiksem, pikenevad ainult vahed (Farnsworthi meetod).",
	"audio.peata_heli": "Peata",
	"audio.salvesta_heli": "Salvesta",
	"audio.salvesta_nimega": "Salvesta nimega…",
	"audio.tahtede_kiirus": "Tähtede\nkiirus",
	"audio.uldine_kiirus": "Üld-\nkiirus",
	# common
	"common.esita_heli": "Kuula",
	"common.heli_ei_onnestunud_esitada": "Heli esitamine ebaõnnestus.",
	"common.liigu_edasi": "Järgmine",
	"common.liigu_tagasi": "Eelmine",
	"common.lopeta_treening": "Lõpeta",
	"common.lopp": "Valmis",
	"common.morse_tekst": "Morse → tekst",
	"common.ok": "OK",
	"common.progress": "{percent:.1f}% läbitud",
	"common.question_counter": "Küsimus {number}/{total}",
	"common.tagasi": "Tagasi",
	"common.tagasi_avalehele": "Avalehele",
	"common.tagasi_valikute_juurde": "Valikute juurde",
	"common.tekst_morse": "Tekst → Morse",
	# errors
	"error.andmed_ei_uhti_kontrolli": "Andmed ei klapi. Kontrolli sisendit.",
	"error.generic": "Viga: {details}",
	"error.heli_esitamine_ebaonnestus": "Heli esitamine ebaõnnestus.",
	"error.heli_esitamiseks_puudub_morsekoodi": "Pole morsekoodi, mida esitada.",
	"error.helifaili_loomine_ebaonnestus": "Heli loomine ebaõnnestus.",
	"error.helifaili_salvestamine_ebaonnestus": "Salvestamine ebaõnnestus.",
	"error.oled_joudnud_harjutuse_loppu": "Harjutus on lõppenud.",
	"error.palun_sisesta_tekst_enne": "Sisesta enne tõlkimist tekst.",
	"error.ressursi_laadimine_ebaonnestus": "Ressursi laadimine ebaõnnestus.",
	"error.seadistus_on_vigane": "Vigane seadistus.",
	"error.seanss_on_vigases_olekus": "Harjutus on vigases olekus. Alusta uuesti.",
	"error.seanss_pole_kaivitatud_palun": "Harjutus pole alanud. Alusta uuesti.",
	"error.sisend_sisaldab_morsekoodi_mida": "Sisendis on tundmatu morsekood.",
	"error.sisend_sisaldab_tahemarki_mida": "Sisendis on märk, millel pole morsekoodi.",
	"error.tolkimine_ebaonnestus_kontrolli_sisendit": "Tõlkimine ebaõnnestus. Kontrolli sisendit.",
	"error.unsupported_character": "Märki '{char}' ei toetata.",
	"error.vajalikku_ressurssi_ei_leitud": "Ressurssi ei leitud.",
	"error.valitud_reziim_pole_toetatud": "See režiim pole toetatud.",
	# flashcards
	"flashcards.did_not_know": "Ei teadnud",
	"flashcards.heli": "Heli",
	"flashcards.kirjavahemarkide_andmed_puuduvad": "Kirjavahemärkide kaarte pole.",
	"flashcards.knew_it": "Teadsin",
	"flashcards.kuula_heli": "Kuula",
	"flashcards.numbrikaartide_andmed_puuduvad": "Numbrikaarte pole.",
	"flashcards.opi_kirjavahemarke": "Kirjavahemärgid",
	"flashcards.opi_numbreid": "Numbrid",
	"flashcards.opi_tahti": "Tähed",
	"flashcards.poora_kaarti": "Pööra",
	"flashcards.sumbolitega_tutvumine": "Õppekaardid",
	"flashcards.tahekaartide_andmed_puuduvad": "Tähekaarte pole.",
	"flashcards.tubli_too_koik_kaardid": "Tubli! Kõik kaardid on läbi vaadatud.",
	"flashcards.vali_kategooria_mida_soovid": "Vali, mida õppida. Märgid, mida sa ei teadnud, tulevad järgmine kord varem ette.",
	# test grades and feedback
	"grade.a": "A (suurepärane) / {percentage}%",
	"grade.b": "B (väga hea) / {percentage}%",
	"grade.c": "C (hea) / {percentage}%",
	"grade.d": "D (rahuldav) / {percentage}%",
	"grade.e": "E (kasin) / {percentage}%",
	"grade.f": "F (mitterahuldav) / {percentage}%",
	"grade.hakkab_juba_vaikselt_tulema": "Hakkab tulema.\nHarjuta veel paar korda ja tulemus paraneb.",
	"grade.paris_hea_tundub_et": "Väga hea tulemus!",
	"grade.punktisumma_pole_just_koige": "Seekord jäi tulemus nõrgaks.\nHarjuta veel ja proovi uuesti.",
	"grade.score": "Punkte: {points} / {max_points}",
	"grade.vaga_super_oled_testi": "Suurepärane!\nOled tõeline morsekoodi meister.",
	# loading screen
	"splash.audio": "Valmistan heli ette…",
	"splash.data": "Laadin harjutusi ja sinu edusamme…",
	"splash.ready": "Valmis!",
	"splash.screens": "Avan vaateid…",
	"splash.starting": "Käivitan…",
	# hubs (two-level home menu)
	"hub.cards_description": "Tähed, numbrid ja kirjavahemärgid koos heliga.",
	"hub.keyer_description": "Saada morsekoodi tühikuklahviga ja näed kohe, mida saatsid.",
	"hub.koch_description": "Kuula märgirühmi ja kirjuta kuuldu üles. Uued märgid avanevad järk-järgult.",
	"hub.learn_subtitle": "Õpi märke nägemise või kuulmise järgi.",
	"hub.learn_title": "Õpe",
	"hub.practice_subtitle": "Harjuta tõlkimist või saatmist.",
	"hub.practice_title": "Harjutused",
	"hub.translation_description": "Tõlgi lauseid või juhuslikke sõnu mõlemas suunas.",
	# home and introduction
	"home.caption_intro": "Kuidas morsekood töötab",
	"home.caption_learn": "Õppekaardid ja kuulamine",
	"home.caption_practice": "Tõlkimine ja saatmine",
	"home.caption_sandbox": "Vaba tõlkimine ja heliseaded",
	"home.caption_test": "Test aja peale, lõpus hinne",
	"home.ope_cards": "Õppekaardid",
	"home.translation": "Tõlkimine",
	"home.harjutused": "Harjutused",
	"home.keyer": "Saatmine",
	"home.koch": "Kuulamine",
	"home.morsekoodi_rakendus": "Morsekoodi treener",
	"home.ope": "Õpe",
	"home.programm_morsekoodi_oppimiseks_harjutamiseks": "Õpi, harjuta, testi ja tõlgi morsekoodi.",
	"home.sandbox": "Katsetamine",
	"home.test": "Test",
	"home.theme_dark": "Tume",
	"home.theme_dark_emoji": "🌙 Tume",
	"home.theme_light": "Hele",
	"home.theme_light_emoji": "🌞 Hele",
	"home.tutvustus": "Tutvustus",
	"home.valju_programmist": "Välju",
	# introduction page
	"intro.subtitle": "Kirjuta sõna, vaata selle rütmi ja kuula, kuidas see kõlab.",
	"intro.entry": "Sinu sõna",
	"intro.listen": "Kuula",
	"intro.stop": "Peata",
	"intro.hint": "Üks ühik on ühe punkti pikkus. Osuta kaardile, et näha seda ajateljel.",
	"intro.dot": "Punkt",
	"intro.dash": "Kriips",
	"intro.gap": "Vahe tähe sees",
	"intro.letter_gap": "Tähtede vahe",
	"intro.word_gap": "Sõnade vahe",
	"intro.one_unit": "1 ühik",
	"intro.units": "{count} ühikut",
	"intro.next": "Kust alustada?",
	# keyer practice
	"keyer.check": "Kontrolli",
	"keyer.clear": "Puhasta",
	"keyer.correct": "Õige!",
	"keyer.intro": (
		"Vajuta tühikuklahvi või allolevat ala: lühike vajutus on punkt, pikk on kriips.\n"
		"Kiirust saad muuta katsetamise lehel."
	),
	"keyer.new_word": "Uus sõna",
	"keyer.pad": "Vajuta siia või kasuta tühikuklahvi",
	"keyer.speed": "Eesmärk {wpm} WPM",
	"keyer.target": "Saada: {word}",
	"keyer.title": "Saatmine",
	"keyer.wrong": "Pole päris õige. Proovi uuesti.",
	"keyer.your_speed": "sinu kiirus ~{wpm} WPM",
	# Koch listening lessons
	"koch.check": "Kontrolli",
	"koch.correct_answer": "Õige: {text}",
	"koch.entry_placeholder": "Kirjuta kuuldud märgid",
	"koch.intro": (
		"Kuula märgirühmi ja kirjuta kuuldu üles. Alustad kahest märgist; "
		"kui vähemalt 90% on õige, lisandub järgmine."
	),
	"koch.level": "Tase {level}/{max_level} – õpitavad märgid:",
	"koch.level_down": "− Tase",
	"koch.level_up": "+ Tase",
	"koch.listen_new": "Kuula uut märki",
	"koch.new_char": "Uusim märk: {char}   {morse}",
	"koch.new_exercise": "Uus harjutus",
	"koch.no_audio": "Heliseadet ei leitud, aga see harjutus vajab heli.",
	"koch.not_passed": "{percent}% õigesti. Uue märgi avamiseks on vaja 90%.",
	"koch.passed_all": "{percent}% õigesti. Kõik märgid on juba avatud!",
	"koch.passed_level_up": "{percent}% õigesti – tase läbitud! Uus märk: {char}",
	"koch.play_again": "Kuula uuesti",
	"koch.start_hint": "Vajuta „Uus harjutus“, kuula ja kirjuta kuuldu üles.",
	"koch.title": "Kuulamine (Kochi meetod)",
	# test review
	"review.correct": "Õige! Punkte: {points}\n\nÕige vastus:\n{expected}",
	"review.labivaatus": "Ülevaade",
	"review.labivaatus_lopetatud": "Ülevaade lõpetatud",
	"review.lopeta_labivaatus": "Lõpeta ülevaade",
	"review.oled_koik_kusimused_ule": "Kõik vastused on üle vaadatud.",
	"review.partial": "Osaliselt õige. Punkte: {points}\n\nÕige vastus:\n{expected}",
	"review.time_spent": "Aega kulus: {seconds} s",
	"review.wrong": "Vale. Punkte: {points}\n\nÕige vastus:\n{expected}",
	"review.your_answer": "Sinu vastus: {answer}",
	# sandbox
	"sandbox.ei_ole_helifaili_salvestamiseks": "Pole midagi salvestada.",
	"sandbox.file_saved": "Salvestatud:\n{path}",
	"sandbox.helifail_salvestatud": "Fail salvestatud",
	"sandbox.helifaili_ei_onnestunud_salvestada": "Salvestamine ebaõnnestus.",
	"sandbox.katseta_erinevaid_tolkesuundi_muuda": "Tõlgi vabalt mõlemas suunas, muuda heli ja salvesta tulemus helifailina.",
	"sandbox.kliki_tolgi_et_kuvada": "Tulemus ilmub siia…",
	"sandbox.morse": "Morse",
	"sandbox.puhasta": "Puhasta",
	"sandbox.salvesta_helifail": "Salvesta helifail",
	"sandbox.sandbox_tolkimine": "Katsetamine",
	"sandbox.sisesta_algtekst_morsekood_siia": "Sisesta tekst või morsekood…",
	"sandbox.sisesta_tekst_voi_morsekood": "Sisesta tekst või morsekood ja vajuta „Tõlgi“.",
	"sandbox.tekst": "Tekst",
	"sandbox.tolgi": "Tõlgi",
	"sandbox.tolkesuund": "Tõlkesuund",
	"sandbox.wav_helifail": "WAV-helifail",
	# timed test
	"test.alusta": "Alusta",
	"test.ei_soovi_kordamist": "Ei, harjutan veel",
	"test.fact_count": "küsimust",
	"test.fact_directions": "tekst ja morse",
	"test.fact_grade": "hinne lõpus",
	"test.fact_time": "aja peale",
	"test.jah_alusta_testi": "Jah, alusta",
	"test.kas_oled_valmis": "Kas oled valmis?",
	"test.katkesta_test": "Katkesta",
	"test.lopeta_test": "Lõpeta test",
	"test.oled_joudnud_testreziimi_juurde": "Võid alustada kohe või enne veel harjutada.",
	"test.progress_zero": "0.0% läbitud",
	"test.question_zero": "Küsimus 0/0",
	"test.sentence_speed": "Lausete kiirus: {speed} lauset/min",
	"test.sisesta_vastus_siia": "Sisesta vastus",
	"test.tagasi_menuusse": "Menüüsse",
	"test.testi_alustades_kaivitub_taimer": "Aeg hakkab jooksma kohe, kui alustad.\nKui testist lahkud, siis see katkeb.",
	"test.testi_andmed_puuduvad": "Testi pole",
	"test.testi_ennast": "Test",
	"test.testreziimi_jaoks_pole_hetkel": "Testiküsimusi pole. Naase avalehele.",
	"test.tulemused": "Tulemused",
	"test.vaata_vastuseid": "Vaata vastuseid",
	"test.word_speed": "Sõnade kiirus: {speed} sõna/min",
	# translation exercises
	"translation.andmeid_pole": "Harjutusi pole",
	"translation.heli_esitatakse": "Esitan heli…",
	"translation.hint": "Vihje: {answer}",
	"translation.kontrolli_vastust": "Kontrolli",
	"translation.naita_vihjet": "Vihje",
	"translation.oige_vastus_tubli_too": "Õige! Tubli.",
	"translation.sellele_kirjele_heli_pole": "Sellel harjutusel heli pole.",
	"translation.sisesta_morsekood_nt": "Morsekood (nt .- -...)",
	"translation.sisesta_tekst": "Tekst",
	"translation.source_fixed": "Laused",
	"translation.source_hint": "Juhuslikes sõnades on rohkem neid märke, mis sulle veel raskusi teevad.",
	"translation.source_random": "Juhuslikud sõnad",
	"translation.tolketreeningu_andmed_puuduvad_palun": "Selles suunas harjutusi pole. Vali menüüst teine suund.",
	"translation.tolkimise_harjutamine": "Tõlkimine",
	"translation.tubli_joudsid_loppu_vajuta": "Tubli, jõudsid lõpuni!",
	"translation.vale_vastus_proovi_uuesti": "Vale. Proovi uuesti!",
	"translation.vali_suund_milles_soovid": "Vali tõlkesuund. Kui jääd hätta, saad vihje.",
	"translation.vihje_on_saadaval_kui": "Vihje on nüüd saadaval.",
}

_active: dict[str, str] = ET


def set_language(catalog: dict[str, str]) -> None:
	"""Switch the UI language (call at startup, before importing the views)."""
	global _active
	_active = catalog


def t(key: str, **values: object) -> str:
	"""Look up *key* in the active language and fill in any *values*."""
	text = _active.get(key) or ET[key]
	return text.format(**values) if values else text


__all__ = ["ET", "set_language", "t"]
