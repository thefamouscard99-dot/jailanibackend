const express = require('express');
const path = require('path');

const app = express();
const uploadsDir = path.join(__dirname, 'utils', 'uploads');

app.use('/utils/uploads', express.static(uploadsDir, {
  maxAge: '1d'
}));

app.get('/', (req, res) => {
  res.send('Static uploads server running');
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Static uploads server listening on http://localhost:${PORT}/utils/uploads`);
});
