import https from 'https';
https.get('https://www.econlib.org/black-markets-raise-their-ugly-head/', (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const matches = body.match(/<img[^>]+src="([^"]+)"/gi);
    if(matches) console.log(matches.slice(0, 10));
  });
});
