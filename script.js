// script.js

// --- Cena básica ---
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// Câmera
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 20);

const controls = new THREE.OrbitControls(camera, renderer.domElement);

// Luz
const light = new THREE.PointLight(0xffffff, 1);
light.position.set(20, 20, 20);
scene.add(light);
scene.add(new THREE.AmbientLight(0x404040));

// Terra
const earthGeometry = new THREE.SphereGeometry(5, 32, 32);
const textureLoader = new THREE.TextureLoader();
const earthMaterial = new THREE.MeshPhongMaterial({
  map: textureLoader.load("https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg"),
  bumpMap: textureLoader.load("https://threejs.org/examples/textures/planets/earth_bump_2048.jpg"),
  bumpScale: 0.1,
  specularMap: textureLoader.load("https://threejs.org/examples/textures/planets/earth_specular_2048.jpg"),
  specular: new THREE.Color("grey")
});
const earth = new THREE.Mesh(earthGeometry, earthMaterial);
scene.add(earth);

// Asteroide (placeholder, só criaremos quando clicar)
let asteroid = null;
let asteroidVelocity = 0;

// --- Simulação ---
document.getElementById("simulate").addEventListener("click", () => {
    // Limpa asteroide anterior
    if (asteroid) {
        scene.remove(asteroid);
        asteroid = null;
    }

    const size = parseFloat(document.getElementById("size").value) / 50; // escala visual
    const velocity = parseFloat(document.getElementById("velocity").value) / 100; // escala de movimento

    // Cria asteroide
    const asteroidGeo = new THREE.SphereGeometry(size, 16, 16);
    const asteroidMat = new THREE.MeshPhongMaterial({ color: 0x888888 });
    asteroid = new THREE.Mesh(asteroidGeo, asteroidMat);

    asteroid.position.set(-30, 0, 0); // começa longe da Terra
    scene.add(asteroid);

    asteroidVelocity = velocity;

    document.getElementById("results").innerText = `Asteroid launched with size ${size.toFixed(2)} and velocity ${velocity.toFixed(2)}.`;
});

// --- Loop ---
function animate() {
    requestAnimationFrame(animate);

    // Rotação da Terra
    earth.rotation.y += 0.001;

    // Movimento do asteroide
    if (asteroid) {
        asteroid.position.x += asteroidVelocity;

        // Checar colisão simples
        const dist = asteroid.position.distanceTo(earth.position);
        if (dist < 5 + asteroid.geometry.parameters.radius) {
            document.getElementById("results").innerText = "Impact detected!";
            createExplosion(asteroid.position.clone());
            scene.remove(asteroid);
            asteroid = null;
        }
    }

    renderer.render(scene, camera);
}
animate();

// Resize
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
function createExplosion(position) {
  const particles = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.1, 8, 8);
  const mat = new THREE.MeshBasicMaterial({ color: 0xff3300 });
  for (let i = 0; i < 50; i++) {
    const p = new THREE.Mesh(geo, mat);
    p.position.copy(position);
    // vetor aleatório
    p.userData.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5
    );
    particles.add(p);
  }
  scene.add(particles);

  // animação rápida
  let life = 60;
  function animateExplosion() {
    life--;
    particles.children.forEach(p => {
      p.position.add(p.userData.velocity);
    });
    if (life > 0) requestAnimationFrame(animateExplosion);
    else scene.remove(particles);
  }
  animateExplosion();
}
