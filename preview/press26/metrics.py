import numpy as np,itertools,csv
from PIL import Image
for v in [25,26]:
 thumb=np.stack([np.array(Image.open(f'proof{v}/{i}.png'),dtype=float) for i in range(1,101)])
 rgb=thumb[:,12:,:,:].reshape(100,26,2,32,2,3).mean((2,4))
 gray=rgb@np.array([.299,.587,.114])
 gray=(gray-gray.mean((1,2),keepdims=True))/gray.std((1,2),keepdims=True).clip(1)
 scores=np.full((2,100,100),np.inf)
 for i,j in itertools.combinations(range(100),2):
  for k,d in enumerate([1,-1]):
   scores[k,i,j]=scores[k,j,i]=np.abs(rgb[i]-rgb[j,:,::d]).mean()/255+.25*np.abs(gray[i]-gray[j,:,::d]).mean()
 with open(f'proof26/nearest{v}.csv','w') as f:
  w=csv.writer(f);w.writerow(['study','direct','allow_flip','closest_allow_flip'])
  for i in range(100):w.writerow([i+1,scores[0,i].min(),scores[:,i].min(),scores[:,i].min(0).argmin()+1])
 for m in [scores[0],scores.min(0)]:
  print(v,'median',np.median(m.min(0)),'min',m.min(),'under .08',(m<.08).sum()//2,'26/98',m[25,97],'24/92',m[23,91])
