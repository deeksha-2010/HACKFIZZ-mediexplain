
const canvas = document.getElementById("medicalCanvas");

if (canvas) {
    const ctx = canvas.getContext("2d");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles = [];
    let animationFrame = null;
    let heartbeatPosition = 0;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const mobileScreen = window.matchMedia("(max-width: 600px)");

    const colors = [
        "rgba(8, 126, 139, 0.25)",
        "rgba(59, 130, 246, 0.25)",
        "rgba(16, 185, 129, 0.25)",
        "rgba(14, 165, 233, 0.25)"
    ];

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function createParticle(startRandom = true) {
        const types = [
            "capsule",
            "pill",
            "plus",
            "heart",
            "bubble"
        ];

        return {
            type: types[Math.floor(Math.random() * types.length)],
            x: random(0, width),
            y: startRandom ? random(0, height) : height + 50,
            size: random(12, 25),
            speed: random(0.25, 0.8),
            sway: random(0.5, 1.5),
            phase: random(0, Math.PI * 2),
            rotation: random(0, Math.PI * 2),
            rotationSpeed: random(-0.004, 0.004),
            opacity: random(0.15, 0.35),
            color: colors[Math.floor(Math.random() * colors.length)]
        };
    }

    function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = mobileScreen.matches ? 14 : 30;

        particles = Array.from(
            { length: count },
            () => createParticle()
        );
    }

    function drawCapsule(size) {
        ctx.save();
        ctx.rotate(-0.6);

        ctx.beginPath();
        ctx.roundRect(
            -size * 0.65,
            -size * 0.25,
            size * 1.3,
            size * 0.5,
            size * 0.25
        );

        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fill();

        ctx.strokeStyle = "rgba(8,126,139,0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -size * 0.25);
        ctx.lineTo(0, size * 0.25);
        ctx.stroke();

        ctx.restore();
    }

    function drawPill(size) {
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);

        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fill();

        ctx.strokeStyle = "rgba(16,185,129,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-size * 0.25, 0);
        ctx.lineTo(size * 0.25, 0);
        ctx.stroke();
    }

    function drawPlus(size) {
        ctx.fillStyle = "rgba(8,126,139,0.45)";

        ctx.fillRect(
            -size * 0.15,
            -size * 0.5,
            size * 0.3,
            size
        );

        ctx.fillRect(
            -size * 0.5,
            -size * 0.15,
            size,
            size * 0.3
        );
    }

    function drawHeart(size) {
        ctx.beginPath();
        ctx.moveTo(0, size * 0.4);

        ctx.bezierCurveTo(
            -size * 0.9, -size * 0.1,
            -size * 0.5, -size * 0.8,
            0, -size * 0.35
        );

        ctx.bezierCurveTo(
            size * 0.5, -size * 0.8,
            size * 0.9, -size * 0.1,
            0, size * 0.4
        );

        ctx.fillStyle = "rgba(16,185,129,0.35)";
        ctx.fill();
    }

    function drawBubble(size) {
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);

        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fill();

        ctx.strokeStyle = "rgba(59,130,246,0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    function drawParticle(particle) {
        ctx.save();

        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.globalAlpha = particle.opacity;

        switch (particle.type) {
            case "capsule":
                drawCapsule(particle.size);
                break;

            case "pill":
                drawPill(particle.size);
                break;

            case "plus":
                drawPlus(particle.size);
                break;

            case "heart":
                drawHeart(particle.size);
                break;

            case "bubble":
                drawBubble(particle.size);
                break;
        }

        ctx.restore();
    }

    function drawHeartbeat() {
        const baseY = height * 0.82;
        const segmentWidth = 150;

        ctx.save();
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(8,126,139,0.16)";

        const startX = -(heartbeatPosition % segmentWidth);

        ctx.moveTo(startX, baseY);

        for (
            let x = startX;
            x < width + segmentWidth;
            x += segmentWidth
        ) {
            ctx.lineTo(x + 30, baseY);
            ctx.lineTo(x + 42, baseY - 8);
            ctx.lineTo(x + 52, baseY + 9);
            ctx.lineTo(x + 65, baseY - 32);
            ctx.lineTo(x + 78, baseY + 4);
            ctx.lineTo(x + 90, baseY);
            ctx.lineTo(x + segmentWidth, baseY);
        }

        ctx.stroke();
        ctx.restore();

        heartbeatPosition += reducedMotion.matches ? 0.15 : 0.6;
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);

        const speed = reducedMotion.matches ? 0.25 : 1;

        particles.forEach(particle => {
            particle.y -= particle.speed * speed;
            particle.phase += 0.01 * speed;

            particle.x +=
                Math.sin(particle.phase) *
                particle.sway * 0.15 * speed;

            particle.rotation +=
                particle.rotationSpeed * speed;

            drawParticle(particle);

            if (particle.y < -40) {
                Object.assign(
                    particle,
                    createParticle(false)
                );
            }
        });

        drawHeartbeat();

        animationFrame = requestAnimationFrame(animate);
    }

    function startAnimation() {
        if (animationFrame !== null) return;

        animationFrame = requestAnimationFrame(animate);
    }

    function stopAnimation() {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopAnimation();
        } else {
            startAnimation();
        }
    });

    window.addEventListener("resize", resizeCanvas);

    mobileScreen.addEventListener("change", resizeCanvas);

    resizeCanvas();

    if (!document.hidden) {
        startAnimation();
    }
}
