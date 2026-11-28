const app = require('./app');
const dotenv = require('dotenv');

dotenv.config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    if (process.env.NODE_ENV !== 'production') {
        console.log(`Server running on port ${PORT}`);
    }
});

// Zamanlanmis yayin kontrolu: baslangicta ve her 60 sn'de bir
const { runScheduledExecutor } = require('./controllers/pageController');
setTimeout(() => runScheduledExecutor(), 15000);
setInterval(() => runScheduledExecutor(), 60000);
