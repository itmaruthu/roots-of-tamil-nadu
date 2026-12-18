const site = new URL(process.env.ROOTS_TEST_URL || 'http://127.0.0.1:8080/');
if (!site.pathname.endsWith('/')) site.pathname += '/';
module.exports = site.href;
