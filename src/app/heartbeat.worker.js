/* Le navigateur ralentit les minuteries d'une page cachée (jusqu'à une par minute), pas celles d'un worker */
setInterval(() => postMessage(0), 1000);
