import 'dotenv/config';
import app from './app.js';
import { isNeonEnabled } from './db.js';
import { isCloudinaryEnabled } from './media.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(
    `AutoControl API escuchando en http://localhost:${PORT} [DB: ${
      isNeonEnabled() ? 'Neon PostgreSQL' : 'Local JSON'
    } | Fotos: ${isCloudinaryEnabled() ? 'Cloudinary' : 'Local'}]`
  );
});
