"""Studio drawing commands for parcels.render.plate. Geometry is in plate pixels."""
from palette import BONE as B, SAND as S, INK as I, PLUM as P, NAVY as N
from palette import TERRACOTTA as C, MUSTARD as Y, MINT as M, RUST as R, SIGNAL as F


class Coast:
    def __init__(self, model):
        self.cmds = []
        self.ed, self.depth = model[0], model[4]

    def poly(self, ink, *points):
        self.cmds.append(('fill', ink, [(int(x), int(y)) for x, y in points]))

    def line(self, ink, a, b, w=2):
        x,y = a
        u,v = b
        dx,dy = (0,w) if abs(u-x)>abs(v-y) else (w,0)
        self.poly(ink,a,b,(u+dx,v+dy),(x+dx,y+dy))

    def rect(self, ink, x,y,w,h):
        self.poly(ink,(x,y),(x+w,y),(x+w,y+h),(x,y+h))

    def oval(self, ink,x,y,w,h):
        # Fixed quarter circle, in hundredths.
        q=[(100,0),(98,20),(92,38),(83,56),(71,71),(56,83),(38,92),(20,98)]
        ring=[]
        for _ in range(4):
            ring.extend((x+w*a//100,y+h*b//100) for a,b in q)
            q=[(-b,a) for a,b in q]
        self.poly(ink,*ring)

    def wall(self, a,b,c, rise, width):
        def curve(j):
            t=32-j
            return tuple((a[i]*t*t+2*b[i]*j*t+c[i]*j*j)//1024 for i in [0,1])
        base=[curve(j) for j in range(33)]
        top=[(x,y-18-rise*j*(64-j)//1024) for j,(x,y) in enumerate(base)]
        ridge=[(x,y-abs(width)*j*(32-j)//512) for j,(x,y) in enumerate(top)]
        self.poly(S,*base,*reversed(top))
        self.poly(B,*top,*reversed(ridge))
        for j in range(10,30,2):
            x,y=top[j]
            if abs(top[j+1][0]-x)<4:
                continue
            self.line(P,(x,y+26),(x,base[j][1]-19),3)

    def steps(self,x,y,dx,dy,n,w):
        for j in range(n):
            u=x+dx*j
            v=y+dy*j
            self.rect(I,u,v,w,dy+1)
            self.rect(B,u,v,w,dy-4)
            self.rect(S,u,v+dy-4,w,3)
        for u in [x,x+w-3]:
            self.line(Y,(u,y-22),(u+dx*(n-1),y+dy*(n-1)-22),3)
            for j in range(0,n,3):
                self.rect(Y,u+j*dx,y+j*dy-22,3,22)

    def flag(self,x,y):
        self.rect(I,x-3,y-86,7,87)
        self.rect(B,x,y-86,2,86)
        self.poly(F,(x+2,y-86),(x+78,y-68),(x+2,y-48))

    def press(self,x,y):
        self.rect(I,x,y,222,134)
        self.line(S,(x+4,y+8),(x+218,y+23))
        for j,ink in enumerate([Y,S,C,M,B]):
            u=x+13+j*40
            v=y+9+j*3
            self.rect(B,u,v,29,42)
            self.rect(ink,u+4,v+6,21,29)
            self.rect(I,u+13,v-3,3,8)
        for u in [x+18,x+181]:
            self.rect(Y,u,y+95,6,39)
        self.rect(R,x+12,y+96,190,6)
        self.rect(Y,x+12,y+88,190,8)
        for j in range(4):
            self.rect(B if j%2 else S,x+35+j*3,y+84-4*j,58,4)
        self.rect(C,x+153,y+69,16,19)
        self.line(B,(x+159,y+73),(x+168,y+52),3)

    def water(self):
        self.rect(N,0,0,1024,1024)
        for j in range(85):
            x=(j*347)%1088-50
            y=(j*179)%1024
            w=30+j*37%108
            self.poly(B if j%4 else S,(x,y),(x+w//3,y-5),(x+w,y),(x+w//2,y+3),(x-20,y+3))
        for x,y in [(874,91),(955,136),(74,840),(807,938)]:
            self.poly(B,(x-85,y+8),(x+29,y-10),(x+139,y+13),(x+49,y+21))
            self.poly(P,(x-54,y+5),(x-22,y-33),(x+12,y-45),(x+66,y+12))
            self.poly(S,(x-54,y+5),(x-22,y-33),(x+12,y-45),(x-13,y-24),(x-25,y+6))

    def compose(self, commands):
        # In v3 each floor strip starts at the back left, goes right/down
        # and then left/down. Vertical strata never have that winding.
        floors = [ps for kind, color, ps in commands
                  if kind == 'fill' and color == B and len(ps) == 4
                  and ps[0][1] < ps[1][1] < ps[2][1] and ps[1][0] > ps[2][0]]
        if not floors:
            raise ValueError('V3 floor missing')
        self.groups = []
        if self.ed == 6:
            self.lobo()
        else:
            self.graft()
        self.groups.append(('coast', self.cmds))
        self.cmds = []
        self.cut(floors)
        self.groups.append(('excavation', self.cmds))
        self.cmds = []
        if self.ed == 9:
            for axis, pos in [(0,385),(1,592),(1,442)]:
                span = [v[1-axis] for poly in self.floor for v in poly if abs(v[axis]-pos)<12 and (axis==0 or v[0]>450)]
                if not span:
                    raise ValueError('Bridge has no landing')
                lo,hi = min(span)-15,max(span)+15
                def deck(ink,a,b,w,h):
                    if axis == 0:
                        self.rect(ink,a,b,w,h)
                    else:
                        self.rect(ink,b,a,h,w)
                deck(I,pos-13,lo,26,hi-lo)
                deck(B,pos-10,lo,20,hi-lo)
                for d in range(lo,hi,10):
                    deck(S,pos-10,d,20,3)
                deck(Y,pos-10,lo,3,hi-lo)
        self.groups.append(('crossings', self.cmds))

    def cut(self, floors):
        # Crop only, no deformation. Keep all floor polygons, including windows.
        def project(x,y):
            if self.ed == 6:
                return x-24,y-25
            return 505+(x-505)*2,545+(y-555)*2
        self.floor = [[project(*p) for p in poly] for poly in floors]
        for poly in self.floor:
            self.poly(I,*poly)

    def lobo(self):
        self.water()
        p=self.poly
        p(P,(0,0),(572,0),(661,75),(725,157),(903,235),(1024,370),(1024,694),(832,981),(732,1024),(0,1024))
        p(I,(0,228),(186,112),(468,83),(799,258),(1024,527),(778,974),(0,905))
        p(N,(0,0),(425,0),(534,63),(234,54),(99,150),(0,159))
        p(Y,(0,131),(76,96),(95,103),(192,61),(145,113),(0,171))
        p(N,(666,78),(759,177),(880,206),(1024,286),(1024,409),(839,284))
        p(B,(109,415),(532,306),(927,399),(921,738),(507,911),(89,676))
        p(Y,(124,496),(514,369),(849,441),(864,669),(488,845),(137,689))
        self.press(247,178)
        self.steps(432,309,9,11,13,82)
        self.wall((292,120),(781,241),(804,594),220,72)
        self.wall((487,474),(118,238),(76,793),224,66)
        self.oval(B,505,544,366,217)
        self.oval(S,505,544,347,199)
        self.oval(B,505,544,336,190)
        self.rect(I,624,362,5,104)
        self.oval(I,626,361,33,33)
        self.oval(Y,626,361,28,28)
        self.oval(B,619,354,9,9)
        self.steps(161,537,4,12,23,71)
        self.wall((936,575),(729,973),(221,938),145,-75)
        p(P,(0,686),(121,751),(215,871),(303,898),(459,1024),(0,1024))
        p(N,(0,706),(110,783),(146,891),(271,944),(302,1024),(0,1024))
        p(I,(0,858),(110,885),(64,895),(219,1024),(0,1024))
        p(S,(0,911),(73,953),(123,1024),(0,1024))
        p(N,(494,1024),(612,931),(831,784),(922,630),(1024,594),(1024,709),(893,842),(765,1024))
        p(P,(807,907),(1024,752),(1024,891),(946,860))
        p(Y,(601,976),(666,889),(709,875),(692,901),(775,858),(722,928))
        self.flag(435,114)

    def graft(self):
        self.water()
        p=self.poly
        p(P,(0,0),(1024,0),(1024,466),(909,592),(771,630),(632,816),(277,1024),(0,1024))
        p(I,(0,143),(177,55),(615,128),(954,9),(704,501),(498,886),(234,559))
        p(R,(0,22),(139,94),(336,60),(170,125))
        p(Y,(0,0),(190,64),(41,41))
        p(Y,(326,346),(433,418),(469,720),(390,557))
        p(C,(572,248),(629,226),(479,746),(514,411))
        p(Y,(965,18),(864,269),(504,790),(694,324),(641,273))
        p(B,(965,18),(725,285),(486,822),(459,846),(645,297),(508,307),(599,210))
        p(S,(965,18),(599,210),(508,307),(541,211))
        self.press(278,135)
        self.flag(345,133)
        p(P,(0,208),(160,216),(335,336),(159,483),(293,634),(328,827),(462,882),(278,1024),(0,1024))
        p(C,(0,369),(206,316),(72,390),(0,393))
        p(R,(0,686),(173,582),(318,781),(151,642))
        p(I,(0,743),(201,721),(68,792),(195,876),(0,1015))
        p(P,(125,486),(320,316),(790,347),(813,546),(485,791),(208,780))
        p(R,(148,590),(300,391),(509,486),(693,345),(838,367),(598,672),(384,785))
        p(C,(176,573),(315,422),(509,486),(651,436),(536,671),(326,690))
        p(Y,(199,619),(325,554),(391,578),(451,559),(509,642),(392,693))
        p(S,(317,417),(449,270),(497,272),(411,425),(341,487))
        p(B,(442,458),(628,262),(965,18),(755,269),(584,378))
        p(Y,(417,466),(512,374),(629,326),(645,349),(531,397))
        p(P,(2,810),(109,764),(213,816),(126,795),(56,857))
        p(Y,(10,590),(87,565),(154,580),(44,599))
        self.steps(440,270,-13,9,15,62)
        self.steps(217,659,11,10,16,57)
        p(P,(467,870),(804,382),(1024,269),(1024,519),(877,598),(721,730))
        p(R,(575,780),(834,497),(1024,438),(811,537))
        p(Y,(746,639),(919,501),(1024,475),(931,530))
        p(I,(0,1024),(466,879),(738,724),(512,940),(317,1024))
        p(C,(0,1024),(364,941),(121,1024))
