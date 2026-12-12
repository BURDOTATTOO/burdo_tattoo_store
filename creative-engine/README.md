# BURDO Creative Engine — worker de borradores
No publica ni llama a Meta. No ejecutar hasta autorizar las fotos y el gasto API.
Desde la raíz: npm install --prefix creative-engine; node creative-engine/generate.mjs.
Variables privadas: OPENAI_API_KEY; BURDO_AUTHORIZED_PHOTOS (array JSON de rutas autorizadas de portfolio.json, mínimo 9); BURDO_RECENT_PHOTOS (array JSON opcional); BURDO_PROMOTION (texto aprobado opcional); BURDO_TEXT_MODEL y BURDO_IMAGE_MODEL opcionales.
Cada ejecución produce 3 planes bilingües y 9 PNG 1080×1350 en creative-engine/drafts/AAAA-MM-DD, con manifest.json pendiente de aprobación. No subir borradores al repositorio público. Las fotografías se redimensionan sin regeneración; el fondo se genera por separado.
Pendiente: verificar visualmente candidatos y logo, validar modelos y costes, probar worker, persistir borradores en almacenamiento privado, conectar interfaz CRM, configurar cron y métricas. No hay programación activa. Evitar ejecuciones duplicadas; comprobar existencia del manifiesto antes de invocar el worker. La aprobación local del prototipo no autoriza publicación.
