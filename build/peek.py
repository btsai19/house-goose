import os
import numpy as np,sys
from PIL import Image
R=(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','art')+'/raw/')
n=sys.argv[1:]; s=Image.new('RGB',(520*len(n),520))
for i,k in enumerate(n):
    a=np.load(R+k+'.npy').astype('f4')[...,:3]; s.paste(Image.fromarray((np.clip(a*1.5,0,1)**.45*255).astype('u1')).resize((512,512)),(i*520,0))
s.save(R+'t.png')
