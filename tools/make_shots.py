# Writes data/shots.json (source for scenes) - edit here, then run tools/storyboard.py
import json
S = []
def shot(id, line, t0, t1, type_, era, cam, on_screen, proves, labels, beats, trans, loc, section=None):
    S.append(dict(id=id, line=line, start=t0, end=t1, dur=round(t1 - t0, 2), type=type_, era=era, cam=cam, on_screen=on_screen,
                  proves=proves, labels=labels, beats=beats, transition_in=trans, location=loc, section=section))
C = lambda f, t, tf, tt, fov=40, move='', hold=0: dict(from_=f, to=t, target_from=tf, target_to=tt, fov=fov, move=move, hold=hold)

shot('S01', 1, 0.00, 3.50, 'WIDE', 1805, C([1750, 18, -60], [1665, 34, -88], [1500, 8, -200], [1470, 6, -205], 44, 'dolly in + crane up (softBack)'),
     'Open Bay of Bengal, big swell; 1805 sailing ship (sails set) riding offshore; coast + spit faint in haze', 'big ships stay out at sea - they cannot come close to the coast',
     [dict(text='Bay of Bengal', kind='label', anchor='sea_ahead', t=0.3)], [0.0, 0.3, 1.9, 3.0], 'none (frame 0 = hook)', 'open_sea')
shot('S02', 1, 3.50, 6.62, 'WIDE', 1805, C([1650, 60, -150], [1500, 900, 600], [900, 0, -200], [380, 0, -200], 46, 'crane up + pull back reveal (softBack)'),
     'Reveal: long thin Hope Island spit between the open sea and the calm bay, Cocanada port behind it', 'one sand island shields the whole port',
     [dict(text='(spit outline pulse, no text)', kind='fx', anchor='island_mid', t=4.43)], [3.5, 4.43, 5.4, 6.2], 'hard cut on "oka sand island"', 'aerial')
shot('S03', 2, 6.62, 8.72, 'MEDIUM', 1805, C([300, 30, 180], [230, 24, 120], [0, 5, 0], [0, 5, 0], 40, 'slow dolly in'),
     'Cocanada jetty, godowns, country boats, anchored ships beyond', 'this is the port the story is about',
     [dict(text='KAKINADA PORT', kind='title', zone='label zone top', t=6.7)], [6.62, 6.7, 7.7], 'zoom-through (map -> scene)', 'quay')
shot('S04', 2, 8.72, 12.84, 'WIDE', '1805->1997', C([1300, 650, 900], [1100, 650, 1150], [300, 0, -150], [300, 0, -150], 44, 'slow orbit (8 deg/s)'),
     'Same aerial; props sweep from 1805 jetty to 1997 wharf + cranes + bulk carrier (time dissolve on "modern deep-water hub")', 'the same place changed from colonial trade to a modern hub',
     [dict(text='colonial  ->  modern', kind='label', anchor='quay', t=8.8)], [8.72, 9.78, 10.6, 11.15], 'whip pan', 'aerial')
shot('S05', 3, 12.84, 16.86, 'WIDE->MEDIUM', 1805, C([260, 22, 90], [150, 14, 50], [0, 4, 0], [0, 4, 0], 40, 'dolly in (softBack)'),
     'Back to 1805: Cocanada jetty + godowns + houses; officer small on the jetty', 'in 1805 the British called it Cocanada',
     [dict(text='1805', kind='stamp', zone='label zone upper-left', t=12.9), dict(text='COCANADA', sub='1805 · British era', kind='label', anchor='godowns', t=14.42)],
     [12.84, 12.9, 14.42, 15.5], 'time dissolve (1997 -> 1805) + 1805 stamp', 'quay')
shot('S06', 3, 16.86, 19.89, 'MEDIUM', 1805, C([24, 4.2, 16], [21, 4.0, 13], [9.5, 2.7, -0.5], [10, 2.7, -1], 40, 'gentle push (people ~19% of frame height)'),
     'On the jetty: officer points at rice sacks + cotton bales; boatman carries a sack to a country boat (filmed from his left)', 'rice and cotton from the Godavari delta were shipped from here',
     [dict(text='rice · cotton', kind='label', anchor='jetty_cargo', t=17.2)], [16.86, 17.2, 18.0, 18.7], 'hard cut', 'quay')
shot('S07', '3-4', 19.89, 23.42, 'MEDIUM', 1805, C([50, 12, 40], [95, 10, 22], [30, 0.5, 5], [800, 2, -300], 40, 'follow the loaded boat, then pan east to the horizon spit on the question', hold=0.5),
     'Loaded country boat rows away from the jetty toward the ships; on "Enduku ee place special?" camera turns to the spit on the horizon', 'cargo leaves Cocanada by sea -> why here?',
     [], [19.89, 20.8, 21.76, 22.6], 'hard cut on "export ayyevi"', 'bay')
shot('S08', 4, 23.42, 28.06, 'WIDE (map)', 1805, C([430, 4300, 0], [430, 3800, -40], [430, 0, 0], [430, 0, -40], 34, 'top-down slow push'),
     'Top-down bay map: measuring line draws along Hope Island; storm arrows from the east hit the spit and stop', 'Hope Island is a ~23 km natural wall against cyclones',
     [dict(text='Hope Island', sub='~23 km long', kind='label', anchor='island_mid', t=25.25), dict(text='(cyclone arrows)', kind='fx', anchor='open_sea', t=26.91)],
     [23.42, 24.0, 25.25, 26.91, 27.6], 'zoom-through (scene -> map)', 'map')
shot('S09', 4, 28.06, 30.86, 'WIDE', 1805, C([600, 22, 180], [640, 24, 150], [830, 1, 140], [830, 1, 120], 42, 'slow truck right'),
     'From inside the bay: calm water in front, spit across the frame, rough surf breaking on the far side', 'the bay behind the spit stays calm',
     [], [28.06, 29.0, 30.0], 'zoom-through (map -> scene)', 'bay')
shot('S10', 5, 30.86, 34.44, 'WIDE', 1866, C([150, 24, -1235], [80, 20, -1215], [-130, 12, -1150], [-130, 12, -1150], 40, 'slow dolly in'),
     'Dusk. Ship approaches the dark coast; on "1866" the beacon springs up on the shore', 'ships needed a guide at night',
     [dict(text='1866', kind='stamp', zone='label zone upper-left', t=31.95)], [30.86, 31.95, 32.9, 33.8], 'time dissolve (1805 -> 1866 dusk)', 'lighthouse')
shot('S11', 5, 34.44, 37.98, 'MEDIUM', 1866, C([-85, 12, -1110], [-115, 12, -1100], [-130, 12, -1150], [-130, 14, -1150], 40, 'orbit 120 -> 160 deg (radius 45 m)'),
     'Beacon on its timber frame; officer with telescope at the base; lamp lights up on "start ayyi"', 'Vakalapudi Lighthouse began as a lamp beacon',
     [dict(text='Vakalapudi Lighthouse', sub='1866', kind='label', anchor='lighthouse_lamp', t=34.5)], [34.44, 34.5, 35.5, 36.46, 37.3], 'hard cut', 'lighthouse')
shot('S12', 5, 37.98, 40.36, 'WIDE', 1866, C([700, 22, -1120], [640, 20, -1060], [-130, 15, -1150], [400, 6, -1050], 42, 'hold on the beacon glow, then pan to the ship turning into the bay', hold=0.3),
     'From the sea: beacon glow on the coast, ship rounds the spit tip safely toward the anchorage', 'the beacon guided ships along the coast',
     [], [37.98, 39.0, 40.0], 'hard cut', 'island_tip')
shot('S13', 6, 40.36, 44.76, 'WIDE (section)', 1805, C([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 36, 'side cut-away, slow push'),
     'SECTION A (anchorage -> quay): sea floor rises toward the shore; depth gauge on the right; ship sails in, keel meets the red shallow band and STOPS short of the shore', 'shallow water stops big ships before the shore',
     [dict(text='(depth gauge, no numbers)', kind='gauge', zone='right edge, label zone', t=41.56), dict(text='X', kind='fx', anchor='shore', t=43.4)],
     [40.36, 40.4, 41.56, 42.49, 43.4], 'time dissolve (dusk -> day) + 0.3 s impact shake on "problem"', 'section A', section='A')
shot('S14', 7, 44.76, 47.18, 'WIDE', 1805, C([820, 240, 0], [790, 220, -60], [470, 0, -420], [470, 0, -420], 38, 'slow push'),
     'High aerial: ships anchored far out at the anchorage, jetty far away; dashed distance line draws ship -> jetty', 'so it worked as an anchorage port',
     [dict(text='ANCHORAGE PORT', kind='label', anchor='anchorage', t=45.35)], [44.76, 45.35, 46.2], 'zoom-through (section -> map)', 'aerial')
shot('S15', 7, 47.18, 51.64, 'MEDIUM', 1805, C([491, 5.5, -390], [488, 6.5, -387], [466, 1.5, -413], [300, 1, -250], 40, 'low over water beside the hull: hold on the loading boat, then pan to boats heading for shore', hold=0.35),
     'Country boat alongside an anchored ship; boatman lifts a sack (from his left); several loaded boats row toward the jetty', 'small wooden boats carried the cargo ashore',
     [], [47.18, 48.46, 49.3, 50.5], 'hard cut', 'anchorage')
shot('S16', 8, 51.64, 54.36, 'WIDE', '1805->1997', C([720, 240, -20], [650, 230, -40], [150, 0, -100], [90, 0, -70], 44, 'push-in'),
     'Same anchorage aerial; time dissolve to 1997 (wharf, cranes, bulk carrier appear)', 'how did it become modern? (question beat)',
     [], [51.64, 52.6, 53.04, 53.9], 'hard cut; quick push + 2-frame flash on "ela maarindi?"', 'aerial')
shot('S17', 9, 54.36, 58.28, 'WIDE', 1997, C([520, 260, 260], [430, 220, 200], [0, 0, -60], [0, 0, -60], 42, 'slow dolly in'),
     'Modern deep-water wharf: cranes and container stacks spring up', 'in 1997 the Deep Water Port opened',
     [dict(text='1997', kind='stamp', zone='label zone upper-left', t=54.4), dict(text='Kakinada Deep Water Port', kind='label', anchor='quay', t=56.15)],
     [54.36, 54.4, 55.3, 56.15, 57.2], 'time dissolve continues + 1997 stamp', 'quay')
shot('S18', 9, 58.28, 62.28, 'MEDIUM->WIDE', 1997, C([52, 5, 22], [82, 34, 34], [40, 4.5, 10], [0, 8, -80], 40, 'start on the engineer (~17 m), crane up to reveal the expanding wharf'),
     'Engineer with clipboard on the wharf, cranes swing; on "expand" more stacks + silos pop in', 'privatised in 1999 and expanded fast',
     [dict(text='privatised', sub='1999', kind='label', anchor='wharf_crane', t=58.4)], [58.28, 58.4, 59.3, 60.54, 61.5], 'hard cut', 'quay')
shot('S19', 10, 62.28, 65.14, 'WIDE (section)', 1997, C([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 36, 'side cut-away, slow push'),
     'SECTION B (same style as A, along the channel): channel dredges down, gauge reads 12 m, bulk carrier floats with keel clear', 'a 12 m channel lets big ships in',
     [dict(text='~12 m channel', kind='gauge', zone='right edge, label zone', t=63.0), dict(text='12 m', kind='stamp', zone='label zone upper-left', t=63.99)],
     [62.28, 63.0, 63.99, 64.8], 'zoom-through (scene -> section)', 'section B', section='B')
shot('S20', 10, 65.14, 68.92, 'WIDE->MEDIUM', 1997, C([620, 120, -420], [520, 100, -300], [100, 6, -300], [68, 6, -120], 42, 'follow the bulk carrier down the buoyed channel to the berth'),
     'Bulk carrier sails the buoyed channel and berths directly at the wharf (springs to a stop); cranes swing over it', '50,000-ton ships now dock directly',
     [dict(text='50,000', kind='stamp', zone='label zone upper-left', t=65.2), dict(text='up to ~50,000 DWT', kind='label', anchor='bulk_carrier', t=65.6)],
     [65.14, 65.6, 66.47, 67.3, 68.3], 'zoom-through (section -> scene)', 'channel')
shot('S21', 11, 68.92, 72.00, 'WIDE', '1866->1997', C([-60, 30, -1080], [-40, 40, -1050], [-130, 15, -1150], [-130, 20, -1150], 40, 'slow crane up'),
     '1866 dusk beacon glowing -> dissolves to the masonry tower in daylight', 'the light that guided ships since 1866',
     [dict(text='Vakalapudi Lighthouse', sub='1866', kind='label', anchor='lighthouse_lamp', t=70.37, until=71.25), dict(text='masonry tower 1878–79', kind='label', anchor='lighthouse_lamp', t=71.3)],
     [68.92, 69.9, 70.37, 71.3], 'time dissolve (-> 1866 dusk)', 'lighthouse')
shot('S22', 11, 72.00, 77.39, 'WIDE', 1997, C([60, 90, -900], [700, 600, 700], [-130, 20, -1150], [100, 0, -200], 44, 'hold on the lighthouse, then pull back + crane up over the bay to the port', hold=0.22),
     'Daylight pull-back: lighthouse -> bay -> port; rice, fertilizer and coal piles pop in on the wharf; final title', "today the port exports rice, fertilizers and coal - Andhra Pradesh's pride",
     [dict(text='rice · fertilizers · coal', kind='label', anchor='cargo_piles', t=72.6, until=76.55), dict(text='Andhra Pradesh', kind='label', anchor='town_view', t=74.6, until=76.55), dict(text='KAKINADA PORT', kind='title', zone='label zone centre', t=76.64)],
     [72.0, 72.6, 73.4, 74.09, 75.1, 76.64], 'time dissolve (-> 1997 day)', 'aerial')
json.dump(S, open('data/shots.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
