// Variables globales
let scene, camera, renderer;
let player, enemies = [], bullets = [], trees = [];
let playerWeapon;
let gameStarted = false;
let gameState = {
    health: 100,
    maxHealth: 100,
    ammo: 30,
    maxAmmo: 30,
    score: 0,
    isReloading: false,
    playerSpeed: 0.3,
    enemyCount: 0,
    lastShot: 0,
    fireRate: 150,
    waveNumber: 1,
    enemiesPerWave: 100,
    enemiesKilled: 0
};

let keys = {};
let mouse = { x: 0, y: 0, sensitivity: 0.002 };
let clock = new THREE.Clock();
let minimapCtx;
let isPointerLocked = false;
let obstacles = [];

// Initialisation
function init() {
    // Scène
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x87CEEB, 100, 300);

    // Caméra
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x87CEEB);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('gameContainer').appendChild(renderer.domElement);

    // Éclairage
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(100, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 4096;
    directionalLight.shadow.mapSize.height = 4096;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.camera.left = -200;
    directionalLight.shadow.camera.right = 200;
    directionalLight.shadow.camera.top = 200;
    directionalLight.shadow.camera.bottom = -200;
    scene.add(directionalLight);

    // Créer la map
    createTerrain();
    createTrees();
    createBuildings();
    createRocks();

    // Arme du joueur
    createPlayerWeapon();

    // Joueur
    player = {
        position: camera.position,
        velocity: new THREE.Vector3(),
        onGround: true
    };

    // Minimap
    const minimapCanvas = document.getElementById('minimapCanvas');
    minimapCtx = minimapCanvas.getContext('2d');

    // Événements
    setupEventListeners();

    // Démarrer la première vague
    spawnWave();

    // Interface
    updateUI();

    // Démarrer la boucle de jeu
    animate();
}

function createTerrain() {
    // Sol principal avec relief
    const groundGeometry = new THREE.PlaneGeometry(400, 400, 100, 100);

    // Ajouter du relief
    const vertices = groundGeometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
        vertices[i + 2] += Math.sin(vertices[i] * 0.01) * Math.cos(vertices[i + 1] * 0.01) * 3;
    }
    groundGeometry.attributes.position.needsUpdate = true;
    groundGeometry.computeVertexNormals();

    const groundMaterial = new THREE.MeshLambertMaterial({
        color: 0x4a7c59
    });

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Chemins
    for (let i = 0; i < 5; i++) {
        const pathGeometry = new THREE.PlaneGeometry(200, 8);
        const pathMaterial = new THREE.MeshLambertMaterial({ color: 0x8B7355 });
        const path = new THREE.Mesh(pathGeometry, pathMaterial);
        path.rotation.x = -Math.PI / 2;
        path.rotation.z = Math.random() * Math.PI;
        path.position.set(
            (Math.random() - 0.5) * 300,
            0.1,
            (Math.random() - 0.5) * 300
        );
        path.receiveShadow = true;
        scene.add(path);
    }
}

function createTrees() {
    for (let i = 0; i < 80; i++) {
        const tree = createTree();
        const x = (Math.random() - 0.5) * 380;
        const z = (Math.random() - 0.5) * 380;

        tree.position.set(x, getTerrainHeight(x, z), z);
        trees.push(tree);
        obstacles.push({
            position: new THREE.Vector3(x, 0, z),
            radius: 2
        });
        scene.add(tree);
    }
}

function createTree() {
    const treeGroup = new THREE.Group();

    // Tronc
    const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.8, 8);
    const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 4;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    // Feuillage
    const leavesGeometry = new THREE.SphereGeometry(4);
    const leavesMaterial = new THREE.MeshLambertMaterial({ color: 0x228B22 });
    const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
    leaves.position.y = 10;
    leaves.castShadow = true;
    leaves.receiveShadow = true;

    // Branches
    for (let i = 0; i < 5; i++) {
        const branchGeometry = new THREE.CylinderGeometry(0.1, 0.2, 3);
        const branchMaterial = new THREE.MeshLambertMaterial({ color: 0x654321 });
        const branch = new THREE.Mesh(branchGeometry, branchMaterial);
        branch.position.set(
            Math.random() * 4 - 2,
            6 + Math.random() * 3,
            Math.random() * 4 - 2
        );
        branch.rotation.z = Math.random() * Math.PI / 4;
        branch.castShadow = true;
        treeGroup.add(branch);
    }

    treeGroup.add(trunk, leaves);
    return treeGroup;
}

function createBuildings() {
    for (let i = 0; i < 12; i++) {
        const building = createBuilding();
        const x = (Math.random() - 0.5) * 350;
        const z = (Math.random() - 0.5) * 350;

        building.position.set(x, getTerrainHeight(x, z), z);
        obstacles.push({
            position: new THREE.Vector3(x, 0, z),
            radius: 8
        });
        scene.add(building);
    }
}

function createBuilding() {
    const buildingGroup = new THREE.Group();

    const width = 10 + Math.random() * 15;
    const height = 15 + Math.random() * 25;
    const depth = 10 + Math.random() * 15;

    // Structure principale
    const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
    const buildingMaterial = new THREE.MeshLambertMaterial({
        color: new THREE.Color().setHSL(0.1, 0.3, 0.3 + Math.random() * 0.4)
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.y = height / 2;
    building.castShadow = true;
    building.receiveShadow = true;

    // Toit
    const roofGeometry = new THREE.ConeGeometry(Math.max(width, depth) * 0.7, height * 0.3);
    const roofMaterial = new THREE.MeshLambertMaterial({ color: 0x8B0000 });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.y = height + height * 0.15;
    roof.castShadow = true;

    // Fenêtres
    for (let i = 0; i < 6; i++) {
        const windowGeometry = new THREE.PlaneGeometry(2, 2);
        const windowMaterial = new THREE.MeshBasicMaterial({
            color: Math.random() > 0.5 ? 0xFFFF88 : 0x444444,
            transparent: true,
            opacity: 0.8
        });
        const window = new THREE.Mesh(windowGeometry, windowMaterial);
        window.position.set(
            (Math.random() - 0.5) * width * 0.8,
            height * 0.3 + Math.random() * height * 0.4,
            width / 2 + 0.1
        );
        buildingGroup.add(window);
    }

    buildingGroup.add(building, roof);
    return buildingGroup;
}

function createRocks() {
    for (let i = 0; i < 30; i++) {
        const rockGeometry = new THREE.SphereGeometry(1 + Math.random() * 3);
        const rockMaterial = new THREE.MeshLambertMaterial({ color: 0x696969 });
        const rock = new THREE.Mesh(rockGeometry, rockMaterial);

        const x = (Math.random() - 0.5) * 380;
        const z = (Math.random() - 0.5) * 380;

        rock.position.set(x, getTerrainHeight(x, z) + 1, z);
        rock.castShadow = true;
        rock.receiveShadow = true;

        obstacles.push({
            position: new THREE.Vector3(x, 0, z),
            radius: 2
        });

        scene.add(rock);
    }
}

function getTerrainHeight(x, z) {
    return Math.sin(x * 0.01) * Math.cos(z * 0.01) * 3;
}

function createPlayerWeapon() {
    const weaponGroup = new THREE.Group();

    // Corps de l'arme
    const bodyGeometry = new THREE.BoxGeometry(0.4, 0.4, 2.5);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const weaponBody = new THREE.Mesh(bodyGeometry, bodyMaterial);

    // Canon
    const barrelGeometry = new THREE.CylinderGeometry(0.08, 0.08, 2);
    const barrelMaterial = new THREE.MeshLambertMaterial({ color: 0x111111 });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1, 0.2, 0);

    // Crosse
    const stockGeometry = new THREE.BoxGeometry(0.3, 0.5, 1);
    const stockMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const stock = new THREE.Mesh(stockGeometry, stockMaterial);
    stock.position.set(-1, -0.2, 0);

    weaponGroup.add(weaponBody, barrel, stock);
    weaponGroup.position.set(1.2, -0.8, 1);
    weaponGroup.rotation.y = -0.2;

    camera.add(weaponGroup);
    playerWeapon = weaponGroup;
}

function spawnWave() {
    addCombatMessage(`Vague ${gameState.waveNumber} - ${gameState.enemiesPerWave} ennemis`, "normal");

    for (let i = 0; i < gameState.enemiesPerWave; i++) {
        setTimeout(() => {
            spawnEnemy();
        }, i * 2000);
    }
}

function spawnEnemy() {
    const enemy = createEnemy();

    // Position aléatoire loin du joueur
    let x, z, distance;
    do {
        x = (Math.random() - 0.5) * 300;
        z = (Math.random() - 0.5) * 300;
        distance = Math.sqrt((x - camera.position.x) ** 2 + (z - camera.position.z) ** 2);
    } while (distance < 50);

    enemy.group.position.set(x, getTerrainHeight(x, z), z);
    enemies.push(enemy);
    scene.add(enemy.group);

    gameState.enemyCount++;
    updateUI();

    addCombatMessage("Ennemi détecté!", "damage");
}

function createEnemy() {
    const enemyGroup = new THREE.Group();

    // Corps
    const bodyGeometry = new THREE.BoxGeometry(1.2, 2.4, 0.8);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0xff4444 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1.2;
    body.castShadow = true;

    // Tête
    const headGeometry = new THREE.SphereGeometry(0.4);
    const headMaterial = new THREE.MeshLambertMaterial({ color: 0xffaa88 });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 2.8;
    head.castShadow = true;

    // Yeux
    const eyeGeometry = new THREE.SphereGeometry(0.08);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    const rightEye = leftEye.clone();
    leftEye.position.set(-0.15, 2.9, 0.35);
    rightEye.position.set(0.15, 2.9, 0.35);

    // Arme
    const weaponGeometry = new THREE.BoxGeometry(0.2, 0.2, 1.5);
    const weaponMaterial = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    weapon.position.set(0.8, 2, 0);

    enemyGroup.add(body, head, leftEye, rightEye, weapon);

    return {
        group: enemyGroup,
        health: 100,
        maxHealth: 100,
        speed: 0.05 + Math.random() * 0.03,
        attackCooldown: 0,
        attackRange: 20,
        viewRange: 40,
        lastAttack: 0,
        target: camera.position
    };
}

function setupEventListeners() {
    // Menu de démarrage
    document.getElementById('startButton').addEventListener('click', () => {
        document.getElementById('startMenu').style.display = 'none';
        renderer.domElement.requestPointerLock();
        gameStarted = true;
    });

    // Clavier AZERTY
    document.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (e.code === 'KeyR' && !gameState.isReloading) reload();
        if (e.code === 'Escape') {
            document.exitPointerLock();
        }
    });

    document.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    // Souris
    document.addEventListener('pointerlockchange', () => {
        isPointerLocked = document.pointerLockElement === renderer.domElement;
        if (isPointerLocked) {
            document.addEventListener('mousemove', onMouseMove);
        } else {
            document.removeEventListener('mousemove', onMouseMove);
        }
    });

    document.addEventListener('click', (e) => {
        if (isPointerLocked && gameStarted) {
            e.preventDefault();
            shoot();
        }
    });
}

function onMouseMove(e) {
    if (!isPointerLocked) return;

    camera.rotation.y -= e.movementX * mouse.sensitivity;
    camera.rotation.x -= e.movementY * mouse.sensitivity;
    camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));
}

function updatePlayer() {
    if (!gameStarted) return;

    const direction = new THREE.Vector3();
    const speed = keys['ShiftLeft'] ? gameState.playerSpeed * 1.5 : gameState.playerSpeed;

    // Mouvement AZERTY
    if (keys['KeyZ']) { // Z = Avancer
        direction.z -= 1;
    }
    if (keys['KeyS']) { // S = Reculer
        direction.z += 1;
    }
    if (keys['KeyQ']) { // Q = Gauche
        direction.x -= 1;
    }
    if (keys['KeyD']) { // D = Droite
        direction.x += 1;
    }

    // Appliquer la rotation de la caméra au mouvement
    direction.normalize();
    const moveVector = new THREE.Vector3();
    moveVector.copy(direction);
    moveVector.applyQuaternion(camera.quaternion);
    moveVector.y = 0; // Pas de vol
    moveVector.normalize();

    // Collision avec les obstacles
    const newPosition = camera.position.clone();
    newPosition.add(moveVector.multiplyScalar(speed));

    let canMove = true;
    obstacles.forEach(obstacle => {
        const distance = newPosition.distanceTo(obstacle.position);
        if (distance < obstacle.radius + 1) {
            canMove = false;
        }
    });

    if (canMove) {
        camera.position.add(moveVector.multiplyScalar(speed));
    }

    // Hauteur du terrain
    camera.position.y = Math.max(5, getTerrainHeight(camera.position.x, camera.position.z) + 5);

    // Limites de la map
    camera.position.x = Math.max(-190, Math.min(190, camera.position.x));
    camera.position.z = Math.max(-190, Math.min(190, camera.position.z));
}

function reload() {
    if (gameState.ammo === gameState.maxAmmo) return;

    gameState.isReloading = true;
    addCombatMessage("Rechargement en cours...", "reload");

    // Animation de l'arme
    if (playerWeapon) {
        const originalY = playerWeapon.rotation.x;
        playerWeapon.rotation.x = -0.5;

        setTimeout(() => {
            if (playerWeapon) playerWeapon.rotation.x = originalY;
        }, 1000);
    }

    setTimeout(() => {
        gameState.ammo = gameState.maxAmmo;
        gameState.isReloading = false;
        addCombatMessage("Rechargement terminé!", "normal");
        updateUI();
    }, 2000);
}

function shoot() {
    const now = Date.now();
    if (gameState.ammo <= 0 || gameState.isReloading || now - gameState.lastShot < gameState.fireRate) {
        return;
    }

    gameState.ammo--;
    gameState.lastShot = now;

    // Effet visuel de tir
    createMuzzleFlash();

    // Animation de recul de l'arme
    if (playerWeapon) {
        const originalZ = playerWeapon.position.z;
        playerWeapon.position.z -= 0.2;
        setTimeout(() => {
            if (playerWeapon) playerWeapon.position.z = originalZ;
        }, 100);
    }

    // Raycasting pour détecter les hits
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera({ x: 0, y: 0 }, camera);

    const enemyMeshes = enemies.map(e => e.group.children).flat();
    const intersects = raycaster.intersectObjects(enemyMeshes);

    if (intersects.length > 0) {
        const hitMesh = intersects[0].object;
        const hitEnemy = enemies.find(e => e.group.children.includes(hitMesh));
        if (hitEnemy) {
            const damage = 25 + Math.random() * 15;
            damageEnemy(hitEnemy, damage, intersects[0].point);
        }
    }

    // Balle tracer visuelle
    createBulletTracer();
    updateUI();
}

function createMuzzleFlash() {
    const flash = document.createElement('div');
    flash.className = 'muzzle-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 150);
}

function createBulletTracer() {
    const geometry = new THREE.BufferGeometry();
    const material = new THREE.LineBasicMaterial({ color: 0xffff00, opacity: 0.8, transparent: true });

    const startPoint = camera.position.clone();
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(camera.quaternion);
    const endPoint = startPoint.clone().add(direction.multiplyScalar(100));

    const points = [startPoint, endPoint];
    geometry.setFromPoints(points);

    const line = new THREE.Line(geometry, material);
    scene.add(line);

    // Faire disparaître le tracer
    setTimeout(() => {
        scene.remove(line);
    }, 50);
}

function damageEnemy(enemy, damage, hitPoint) {
    enemy.health -= damage;
    addCombatMessage(`${Math.round(damage)} dégâts infligés!`, "damage");

    // Effet de sang
    createBloodEffect(hitPoint);

    // Effet visuel sur l'ennemi
    enemy.group.children.forEach(child => {
        if (child.material) {
            const originalColor = child.material.color.clone();
            child.material.color.setHex(0xff8888);
            setTimeout(() => {
                if (child.material) child.material.color.copy(originalColor);
            }, 200);
        }
    });

    if (enemy.health <= 0) {
        killEnemy(enemy);
    }
}

function createBloodEffect(position) {
    for (let i = 0; i < 10; i++) {
        const geometry = new THREE.SphereGeometry(0.1);
        const material = new THREE.MeshBasicMaterial({ color: 0x8B0000 });
        const blood = new THREE.Mesh(geometry, material);

        blood.position.copy(position);
        blood.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            Math.random() * 2,
            (Math.random() - 0.5) * 2
        );

        scene.add(blood);

        // Animation et suppression
        const animate = () => {
            blood.position.add(blood.velocity);
            blood.velocity.y -= 0.02; // Gravité
            blood.material.opacity -= 0.05;

            if (blood.material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                scene.remove(blood);
            }
        };
        animate();
    }
}

function killEnemy(enemy) {
    gameState.score += 100;
    gameState.enemyCount--;
    gameState.enemiesKilled++;

    addCombatMessage("Ennemi éliminé! +100 points", "kill");

    // Effet d'explosion
    createExplosion(enemy.group.position);

    // Retirer l'ennemi
    scene.remove(enemy.group);
    const index = enemies.indexOf(enemy);
    enemies.splice(index, 1);

    // Vérifier si la vague est terminée
    if (gameState.enemyCount === 0) {
        gameState.waveNumber++;
        gameState.enemiesPerWave = Math.min(10, 100 + gameState.waveNumber);
        setTimeout(() => {
            spawnWave();
        }, 3000);
    }

    updateUI();
}

function createExplosion(position) {
    // Particules d'explosion
    for (let i = 0; i < 20; i++) {
        const geometry = new THREE.SphereGeometry(0.2);
        const material = new THREE.MeshBasicMaterial({
            color: new THREE.Color().setHSL(0.1, 1, 0.5 + Math.random() * 0.5)
        });
        const particle = new THREE.Mesh(geometry, material);

        particle.position.copy(position);
        particle.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 4,
            Math.random() * 4,
            (Math.random() - 0.5) * 4
        );

        scene.add(particle);

        // Animation
        const animate = () => {
            particle.position.add(particle.velocity);
            particle.velocity.multiplyScalar(0.95);
            particle.material.opacity -= 0.02;

            if (particle.material.opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                scene.remove(particle);
            }
        };
        animate();
    }
}

function updateEnemies() {
    enemies.forEach(enemy => {
        const playerDistance = enemy.group.position.distanceTo(camera.position);

        if (playerDistance < enemy.viewRange) {
            // IA de poursuite
            const direction = new THREE.Vector3()
                .subVectors(camera.position, enemy.group.position)
                .normalize();

            // Éviter les obstacles
            let canMove = true;
            const newPos = enemy.group.position.clone().add(direction.multiplyScalar(enemy.speed));

            obstacles.forEach(obstacle => {
                const distance = newPos.distanceTo(obstacle.position);
                if (distance < obstacle.radius + 1) {
                    canMove = false;
                }
            });

            if (canMove) {
                enemy.group.position.add(direction.multiplyScalar(enemy.speed));
                enemy.group.lookAt(camera.position);
            } else {
                // Contournement d'obstacle basique
                const sideDirection = new THREE.Vector3(-direction.z, 0, direction.x);
                enemy.group.position.add(sideDirection.multiplyScalar(enemy.speed * 0.5));
            }

            // Ajuster la hauteur au terrain
            enemy.group.position.y = getTerrainHeight(enemy.group.position.x, enemy.group.position.z);

            // Attaquer si proche
            if (playerDistance < enemy.attackRange && Date.now() - enemy.lastAttack > 2000) {
                attackPlayer(enemy);
                enemy.lastAttack = Date.now();
            }
        } else {
            // Mouvement de patrouille
            const time = Date.now() * 0.001;
            const patrol = new THREE.Vector3(
                Math.sin(time + enemy.group.position.x) * 0.5,
                0,
                Math.cos(time + enemy.group.position.z) * 0.5
            );
            enemy.group.position.add(patrol.multiplyScalar(enemy.speed * 0.3));
            enemy.group.position.y = getTerrainHeight(enemy.group.position.x, enemy.group.position.z);
        }

        // Limites de la map
        enemy.group.position.x = Math.max(-180, Math.min(180, enemy.group.position.x));
        enemy.group.position.z = Math.max(-180, Math.min(180, enemy.group.position.z));
    });
}

function attackPlayer(enemy) {
    const damage = 15 + Math.random() * 10;
    gameState.health = Math.max(0, gameState.health - damage);

    addCombatMessage(`Vous subissez ${Math.round(damage)} dégâts!`, "damage");

    // Effet visuel de dégâts reçus
    document.body.style.background = "radial-gradient(circle, rgba(255,0,0,0.4), transparent)";
    setTimeout(() => {
        document.body.style.background = "#000";
    }, 300);

    // Secouer la caméra
    const originalPosition = camera.position.clone();
    camera.position.add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5
    ));

    setTimeout(() => {
        camera.position.copy(originalPosition);
    }, 100);

    if (gameState.health <= 0) {
        gameOver();
    }

    updateUI();
}

function gameOver() {
    addCombatMessage("GAME OVER!", "damage");

    // Afficher l'écran de fin
    setTimeout(() => {
        alert(`Game Over!\nScore final: ${gameState.score}\nVagues survécues: ${gameState.waveNumber - 1}\nEnnemis éliminés: ${gameState.enemiesKilled}`);
        location.reload();
    }, 1000);
}

function updateMinimap() {
    if (!minimapCtx) return;

    const ctx = minimapCtx;
    ctx.clearRect(0, 0, 200, 200);

    // Arrière-plan
    const gradient = ctx.createRadialGradient(100, 100, 0, 100, 100, 100);
    gradient.addColorStop(0, 'rgba(0,60,120,0.8)');
    gradient.addColorStop(1, 'rgba(0,20,40,1)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 200, 200);

    // Terrain
    ctx.fillStyle = 'rgba(74,124,89,0.3)';
    ctx.fillRect(0, 0, 200, 200);

    // Obstacles
    ctx.fillStyle = 'rgba(139,69,19,0.6)';
    obstacles.forEach(obstacle => {
        const x = 100 + (obstacle.position.x - camera.position.x) * 0.3;
        const y = 100 + (obstacle.position.z - camera.position.z) * 0.3;

        if (x >= 0 && x <= 200 && y >= 0 && y <= 200) {
            ctx.beginPath();
            ctx.arc(x, y, obstacle.radius * 0.3, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // Ennemis
    ctx.fillStyle = '#ff4444';
    enemies.forEach(enemy => {
        const x = 100 + (enemy.group.position.x - camera.position.x) * 0.3;
        const y = 100 + (enemy.group.position.z - camera.position.z) * 0.3;

        if (x >= 0 && x <= 200 && y >= 0 && y <= 200) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();

            // Indicateur de santé
            const healthPercent = enemy.health / enemy.maxHealth;
            ctx.fillStyle = `rgb(${255 * (1 - healthPercent)}, ${255 * healthPercent}, 0)`;
            ctx.fillRect(x - 3, y - 8, 6 * healthPercent, 2);
            ctx.fillStyle = '#ff4444';
        }
    });

    // Joueur (centre)
    ctx.fillStyle = '#00ff00';
    ctx.beginPath();
    ctx.arc(100, 100, 5, 0, Math.PI * 2);
    ctx.fill();

    // Direction du joueur
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(100, 100);
    ctx.lineTo(
        100 + Math.sin(-camera.rotation.y) * 20,
        100 + Math.cos(-camera.rotation.y) * 20
    );
    ctx.stroke();
}

function updateUI() {
    // Barres de progression
    document.getElementById('healthBar').style.width = `${(gameState.health / gameState.maxHealth) * 100}%`;
    document.getElementById('healthText').textContent = Math.round(gameState.health);

    document.getElementById('ammoBar').style.width = `${(gameState.ammo / gameState.maxAmmo) * 100}%`;
    document.getElementById('ammoText').textContent = `${gameState.ammo}/${gameState.maxAmmo}`;

    document.getElementById('scoreText').textContent = gameState.score;
    document.getElementById('enemyCount').textContent = gameState.enemyCount;
}

function addCombatMessage(message, type = "normal") {
    const log = document.getElementById('combatLog');
    const messageDiv = document.createElement('div');
    messageDiv.className = `combat-message ${type}`;
    messageDiv.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;

    log.appendChild(messageDiv);
    log.scrollTop = log.scrollHeight;

    // Limiter le nombre de messages
    while (log.children.length > 20) {
        log.removeChild(log.firstChild);
    }
}

function animate() {
    requestAnimationFrame(animate);

    updatePlayer();
    updateEnemies();
    updateMinimap();

    renderer.render(scene, camera);
}

// Démarrage du jeu
window.addEventListener('load', () => {
    init();
});

// Redimensionnement
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});