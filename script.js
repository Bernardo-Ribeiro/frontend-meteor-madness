const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000); // fundo temporário

// Câmera
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 20);

// OrbitControls
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

//Luz
const light = new THREE.DirectionalLight(0xffffff, 1);
const Alight = new THREE.AmbientLight( 0x808080 ); // Color y intensidad de la luz
scene.add(Alight); // Añadir la luz a la escena

// pivô para girar a luz
const sunPivot = new THREE.Object3D();
scene.add(sunPivot);

// adiciona a luz ao pivô
sunPivot.add(light);

// cria um target para a luz (aponta para o centro da Terra)
const target = new THREE.Object3D();
target.position.set(0, 0, 20); 
scene.add(target);
light.target = target;

// agora você pode girar o pivô para alinhar a luz com o Sol na textura
sunPivot.rotation.y = 0; // ajuste inicial

// Carregar textura do céu
const loader = new THREE.TextureLoader();
loader.load("texture/asteroid_field_2.png", function(texture) {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = texture;
    scene.environment = texture;
});

// Terra
const earthGeometry = new THREE.SphereGeometry(5, 32, 32);
const textureLoader = new THREE.TextureLoader();

const earthMaterial = new THREE.MeshPhongMaterial({
    map: textureLoader.load("./texture/Earth-Color-Map-8k.png"),
    bumpMap: textureLoader.load("./texture/Earth-Bump-Map-8k.png"),
    bumpScale: 0.1,
    specularMap: textureLoader.load("./texture/8k_earth_specular_map.tif"),
    specular: new THREE.Color(0x111111)
});

const earth = new THREE.Mesh(earthGeometry, earthMaterial);
scene.add(earth);

// Asteroide
let asteroid = null;
let asteroidVelocity = 0;

// Raycaster para clique
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

canvas.addEventListener("click", (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(earth);

    if (intersects.length > 0) {
        const point = intersects[0].point.clone().normalize(); // normaliza para raio 1
        const lat = Math.asin(point.y) * (180 / Math.PI);
        const lon = Math.atan2(point.z, point.x) * (180 / Math.PI);
        console.log("Impact at lat/lon:", lat, lon);

        // preenche os campos HTML
        document.getElementById("latitude").value = lat.toFixed(6);
        document.getElementById("longitude").value = lon.toFixed(6);
    }
});

function sendImpactData(size, velocity, lat, lon) {
    console.log(size, velocity )
    const data = { diameter: size, velocity, lat, lon };
    console.log(data )

    fetch("http://localhost:3000/impacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(resp => console.log("Backend response:", resp))
    .catch(err => console.error("Error sending data:", err));
}


document.getElementById("simulate").addEventListener("click", () => {
    const size = parseFloat(document.getElementById("size").value);
    const velocity = parseFloat(document.getElementById("velocity").value);
    const lat = parseFloat(document.getElementById("latitude").value);
    const lon = parseFloat(document.getElementById("longitude").value);

    // Validação simples
    if (isNaN(lat) || isNaN(lon)) {
        alert("Por favor, insira ou selecione uma latitude e longitude válidas.");
        return;
    }

    // Criação visual do asteroide
    if (asteroid) {
        scene.remove(asteroid);
        asteroid = null;
    }

    const asteroidGeo = new THREE.SphereGeometry(size / 50, 16, 16);
    const asteroidMat = new THREE.MeshPhongMaterial({ color: 0x888888 });
    asteroid = new THREE.Mesh(asteroidGeo, asteroidMat);

    asteroid.position.set(-30, 0, 0);
    scene.add(asteroid);
    asteroidVelocity = velocity / 100;

    document.getElementById("results").innerText =
        `Asteroid launched with size ${size.toFixed(2)}, velocity ${velocity.toFixed(2)}, ` +
        `lat ${lat.toFixed(2)}, lon ${lon.toFixed(2)}.`;

    // Envia os dados pro backend
    sendImpactData(size, velocity, lat, lon);
});


// Loop de animação
function animate() {
    requestAnimationFrame(animate);

    earth.rotation.y += 0.001;

    if (asteroid) {
        asteroid.position.x += asteroidVelocity;

        const dist = asteroid.position.distanceTo(earth.position);
        if (dist < 5 + asteroid.geometry.parameters.radius) {
            document.getElementById("results").innerText = "Impact detected!";
            createExplosion(asteroid.position.clone());
            scene.remove(asteroid);
            asteroid = null;
        }
    }

    controls.update();
    renderer.render(scene, camera);
}
animate();

// Resize
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Função de explosão
function createExplosion(position) {
    const particles = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.1, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3300 });

    for (let i = 0; i < 50; i++) {
        const p = new THREE.Mesh(geo, mat);
        p.position.copy(position);
        p.userData.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5
        );
        particles.add(p);
    }

    scene.add(particles);

    let life = 60;
    function animateExplosion() {
        life--;
        particles.children.forEach(p => p.position.add(p.userData.velocity));
        if (life > 0) requestAnimationFrame(animateExplosion);
        else scene.remove(particles);
    }
    animateExplosion();
}
