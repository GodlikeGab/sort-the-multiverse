"""The measures of the molds, for iron.py and maps.py. A mold is 224 units wide on the page."""
U = 1 / 224
TILT = 70                       # how far the page leans the plane back
RINGS = [94, 82, 70, 58]        # the round one: the middle of each channel, the first temper outside
WIDE = 7.0                      # how wide a channel is
DEEP, FLOOR, FULL = 4.2, -4.7, -1.5   # how deep it is, and how high the metal stands in it
CARD, CORNER = (100, 139.7), 4.8      # the card that lies in the other one
STEPS = [31.2, 23.0, 14.8, 6.6]       # its channels: so far outside the card
BASIN = (77, 95)                      # the one channel of the basin, from and to
FRAME = {'basin': (1.0, -.5, .5), 'mold': (1.12, -.50, .25), 'card': (184.4 / 224, -224.2 / 448, 224.2 / 448), 'beam': (1.92, -.24, .24), 'tile': (1.2, -.6, .6),
         'rim': (60 / 224, -30 / 224, 30 / 224), 'well': (60 / 224, -30 / 224, 30 / 224), 'stud': (64 / 224, -32 / 224, 32 / 224), 'frame': (96 / 224, -48 / 224, 48 / 224), 'boss': (124 / 224, -62 / 224, 62 / 224),
         'back': (104 / 224, -145 / 448, 145 / 448), 'far': (400 / 224, -100 / 224, 100 / 224), 'near': (400 / 224, -100 / 224, 100 / 224)}   # what a picture shows: its width, its foot and its top
