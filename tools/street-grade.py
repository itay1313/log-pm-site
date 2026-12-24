#!/usr/bin/env python3
"""The street film's grade (tools/street-film.sh), written as a 3D LUT: tools/street-grade.py <out.cube>

Two colours are left in the picture, the brand's own: the navy of the evening and the amber of lit windows and lamps.
Shirts, flags and shop signs in any other colour go quiet, so nothing competes with the one orange on the page. The
tones come down to evening, the lamps roll off instead of burning, and black lands on the night the sections stand on.
"""
import numpy as np, sys
N=33
g=np.linspace(0,1,N)
b,gn,r=np.meshgrid(g,g,g,indexing='ij')   # .cube: red fastest
rgb=np.stack([r,gn,b],-1).reshape(-1,3)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
enc=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])
M2=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.0457425,-.8086757660]]);M2[2]=[.0259040371,.7827717662,-.8086757660]
def lab(c): return np.cbrt(lin(c)@M1.T)@M2.T
def rgbof(L): return enc(((L@np.linalg.inv(M2).T)**3)@np.linalg.inv(M1).T)
L=lab(rgb); l,a,bb=L.T; C=np.hypot(a,bb); h=np.degrees(np.arctan2(bb,a))%360
def bump(h,c,w): d=np.abs((h-c+180)%360-180); return np.exp(-(d/w)**2)
amber=bump(h,72,30); blue=bump(h,255,42)
keep=np.clip(.16+.74*amber+.46*blue,0,.9)
# pull what is left towards the two hues
hh=np.where(amber>blue, h+((66-h+180)%360-180)*.45, h+((248-h+180)%360-180)*.6)
C2=C*keep; C2=.17*np.tanh(C2/.17)
# tone: a little deeper, the highlights roll off, black lands on the night
x=np.clip(l,0,1); y=x**1.16; y=.125+.775*y; y=np.where(y>.78,.78+.12*np.tanh((y-.78)/.12),y)
a2=C2*np.cos(np.radians(hh)); b2=C2*np.sin(np.radians(hh))
sh=np.clip(1-x/.55,0,1)**1.3   # shadows lean to navy (h 248)
a2+=sh*.030*np.cos(np.radians(248)); b2+=sh*.030*np.sin(np.radians(248))
o=np.clip(rgbof(np.stack([y,a2,b2],-1)),0,1)
with open(sys.argv[1],'w') as f:
  f.write('LUT_3D_SIZE %d\n'%N); f.writelines('%.5f %.5f %.5f\n'%tuple(v) for v in o)
