// Purpose: Starts the HTTP listener using the configured port. Connects the app factory to the running Node process.
import app from './app.js';

const PORT = process.env.PORT || 3000;


app.listen(PORT, () => {
  console.log(`Salon API listening on port ${PORT}`);
});