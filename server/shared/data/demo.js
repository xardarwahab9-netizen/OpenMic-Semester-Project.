export const people=['Bilal Raza','Hina Siddiqui','Open Strings','Zain Ahmed','Ali Khan','Maryam Tariq','','Usman Farooq','','Noor Jahan','','Danish Khan'];
export const acts=['Stand-up','Poetry','Band','Stand-up','Acoustic guitar','Vocals','','Comedy','','Poetry','','Guitar'];
export const slots=people.map((name,i)=>({id:i+1,time:`${i<6?'7':'8'}:${String((30+i*5)%60).padStart(2,'0')}`,name,act:acts[i]}));
export const events=[['Thursday Open Mic Night','The Blue Note Café','Thu · 7:30 PM','Music',9,12],['Poetry & Chai Evening','Kitab Ghar Lounge','Fri · 6:00 PM','Poetry',5,10],['Laugh Lounge Stand-up','Comedy Cellar PK','Sat · 9:00 PM','Comedy',6,8],['Acoustic Sundays','The Garden Stage','Sun · 5:00 PM','Music',6,14],['Words Unplugged Spoken Word','Café Aroma Hall','Tue · 8:00 PM','Poetry',10,10]];
export const performerNames=['Ali Khan','Hina Siddiqui','Zain Ahmed','Maryam Tariq','Usman Farooq','Noor Jahan','Danish Khan','Areeba Noor','Hamza Iqbal'];
export const venues=['The Blue Note Café','Laugh Lounge','Campus Coffee House','Riverside Stage','Old Town Books','Brew & Banter','The Attic Room'];
