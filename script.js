// ===== ÉTAT DU JEU =====
class GameState {
    constructor() {
        this.euros = 0;
        this.reputation = 0;
        this.materials = 0;
        this.population = 1;
        this.campLevel = 1;
        this.incomePerSecond = 0;
        this.totalEarned = 0;
        this.prestigeLevel = 0;
        
        // Nouvelles ressources avancées
        this.influence = 0;      // 🎭 Pouvoir politique/social
        this.savoirFaire = 0;    // 🎨 Compétences artisanales
        this.contacts = 0;       // 🤝 Réseau social
        this.prestige = 0;       // 👑 Statut social
        
        // Multiplicateurs de prestige
        this.incomeMultiplier = 1;
        this.buildSpeedMultiplier = 1;
        
        // Upgrades possédés
        this.buildings = {
            caravans: 1,
            chapiteau: 0,
            atelier: 0,
            orchestre: 0,
            garage: 0,
            
            // Nouveaux bâtiments avancés
            ecoleMusique: 0,      // École de Musique
            bureauCourtage: 0,    // Bureau de Courtage  
            salleFetes: 0,        // Salle des Fêtes
            forgeArtisanale: 0,   // Forge Artisanale
            reseauContrebande: 0, // Réseau de Contrebande
            manegeEquestre: 0,    // Manège Équestre
            consultationVoyante: 0, // Consultation Voyante
            marcheAuxPuces: 0     // Marché aux Puces
        };
        
        // Actions débloquées
        this.unlockedActions = ['pickpocket', 'scavenging', 'begging'];
        
        // Temps de dernière sauvegarde
        this.lastSave = Date.now();
        
        // Statistiques
        this.stats = {
            totalClicks: 0,
            totalBuildings: 1,
            timePlayedSeconds: 0,
            prestigeCount: 0
        };
    }
}

// ===== GESTIONNAIRE PRINCIPAL DU JEU =====
class CampManoucheTycoon {
    constructor() {
        this.gameState = new GameState();
        this.isFirstTime = true;
        this.activeTab = 'buildings';
        
        // Configuration des actions
        this.actions = {
            pickpocket: { 
                min: 2, max: 8, 
                reputation: 1,
                materials: 0,
                cooldown: 0,
                unlockReq: 0 
            },
            scavenging: { 
                min: 1, max: 2, 
                reputation: 0.5,
                materials: {min: 1, max: 3},
                cooldown: 0,
                unlockReq: 0 
            },
            begging: { 
                min: 1, max: 4, 
                reputation: 0.2,
                materials: 0,
                cooldown: 0,
                unlockReq: 0 
            },
            fighting: { 
                min: 5, max: 15, 
                reputation: 3,
                materials: 0,
                cooldown: 2000,
                unlockReq: 50 
            },
            smuggling: { 
                min: 10, max: 25, 
                reputation: 2,
                materials: 0,
                cooldown: 5000,
                unlockReq: 100 
            },
            
            // Nouvelles actions pour ressources avancées
            musicStreet: {
                min: 0, max: 2,
                reputation: 0,
                savoirFaire: {min: 1, max: 3},
                euros: {min: 3, max: 8},
                cooldown: 0,
                unlockReq: 150,
                description: "Musique de rue"
            },
            networkBuilding: {
                min: 0, max: 1,
                reputation: 1,
                contacts: {min: 1, max: 2},
                influence: 1,
                cooldown: 3000,
                unlockReq: 200,
                description: "Créer des contacts"
            },
            fortuneTelling: {
                min: 5, max: 15,
                reputation: 0,
                influence: {min: 1, max: 3},
                contacts: 1,
                cooldown: 4000,
                unlockReq: 250,
                description: "Dire la bonne aventure"
            },
            horseTrading: {
                min: 20, max: 50,
                reputation: 1,
                prestige: {min: 1, max: 2},
                materials: {min: -2, max: 5}, // Peut perdre ou gagner
                cooldown: 6000,
                unlockReq: 300,
                description: "Maquignonnage"
            }
        };
        
        // Configuration des upgrades
        this.upgrades = {
            caravan: { 
                cost: { euros: 100, materials: 25 }, 
                effect: 'population',
                baseIncome: 0,
                unlocked: true 
            },
            chapiteau: { 
                cost: { euros: 500, materials: 100 }, 
                effect: 'income',
                baseIncome: 2,
                unlockReq: 3,
                unlocked: false 
            },
            atelier: { 
                cost: { euros: 800, materials: 200 }, 
                effect: 'income',
                baseIncome: 5,
                requiresBuilding: 'chapiteau',
                unlocked: false 
            },
            orchestre: { 
                cost: { euros: 2000, reputation: 50 }, 
                effect: 'income',
                baseIncome: 10,
                requiresBuilding: 'chapiteau',
                unlocked: false 
            },
            garage: { 
                cost: { euros: 5000, materials: 500 }, 
                effect: 'income',
                baseIncome: 25,
                unlockReq: 5,
                unlocked: false 
            },
            
            // Nouveaux bâtiments avancés
            ecoleMusique: {
                cost: { euros: 3000, materials: 200, savoirFaire: 50 },
                effect: 'resource_generation',
                baseIncome: 3, // euros/sec
                resourceGen: { savoirFaire: 2 }, // savoir-faire/sec  
                unlockReq: 6,
                unlocked: false
            },
            bureauCourtage: {
                cost: { euros: 8000, influence: 25, contacts: 30 },
                effect: 'resource_exchange',
                baseIncome: 8,
                resourceGen: { contacts: 1, influence: 0.5 },
                unlockReq: 7,
                unlocked: false
            },
            salleFetes: {
                cost: { euros: 12000, materials: 400, savoirFaire: 100 },
                effect: 'influence_generator',
                baseIncome: 15,
                resourceGen: { influence: 3 },
                resourceCost: { euros: 2 }, // Coût de fonctionnement
                unlockReq: 8,
                unlocked: false
            },
            forgeArtisanale: {
                cost: { euros: 6000, materials: 300, savoirFaire: 75 },
                effect: 'materials_converter',
                baseIncome: 12,
                conversion: { materials: 1, euros: 8 }, // 1 matériau -> 8 euros
                unlockReq: 6,
                unlocked: false
            },
            reseauContrebande: {
                cost: { euros: 20000, reputation: 100, contacts: 50 },
                effect: 'high_risk_income',
                baseIncome: 40,
                riskFactor: 0.1, // 10% chance d'événement négatif
                unlockReq: 10,
                unlocked: false
            },
            manegeEquestre: {
                cost: { euros: 25000, materials: 600, prestige: 20 },
                effect: 'prestige_generator',
                baseIncome: 30,
                resourceGen: { prestige: 2 },
                unlockReq: 12,
                unlocked: false
            },
            consultationVoyante: {
                cost: { euros: 4000, influence: 40, savoirFaire: 60 },
                effect: 'multi_resource',
                baseIncome: 5,
                resourceGen: { influence: 1, contacts: 1 },
                unlockReq: 7,
                unlocked: false
            },
            marcheAuxPuces: {
                cost: { euros: 7000, contacts: 35, materials: 250 },
                effect: 'recycling_optimizer',
                baseIncome: 10,
                materialBonus: 1.5, // Bonus sur récupération de matériaux
                unlockReq: 6,
                unlocked: false
            }
        };
        
        this.init();
    }
    
    init() {
        this.loadGame();
        this.bindEvents();
        this.updateUI();
        this.updateCampVisualization(); // S'assurer que le camp est affiché correctement au démarrage
        this.startGameLoop();
        this.checkOfflineGains();
    }
    
    // ===== GESTION DES ÉVÉNEMENTS =====
    bindEvents() {
        // Actions manuelles
        document.querySelectorAll('.action-btn').forEach(btn => {
            if (!btn.classList.contains('locked')) {
                btn.addEventListener('click', (e) => {
                    this.performAction(btn.dataset.action, e);
                });
            }
        });
        
        // Onglets
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchTab(btn.dataset.tab);
            });
        });
        
        // Achats d'upgrades
        document.getElementById('buy-caravan').addEventListener('click', () => {
            this.buyUpgrade('caravan');
        });
        
        // Gestion dynamique des autres upgrades
        this.bindUpgradeButtons();
        
        // Prestige
        document.getElementById('prestige-btn').addEventListener('click', () => {
            this.performPrestige();
        });
        
        // Modal gains offline
        document.getElementById('claim-offline').addEventListener('click', () => {
            this.claimOfflineGains();
        });
        
        // Sauvegarde automatique
        setInterval(() => {
            this.saveGame();
        }, 30000); // Sauvegarde toutes les 30 secondes
    }
    
    // ===== ACTIONS MANUELLES =====
    performAction(actionType, event) {
        const action = this.actions[actionType];
        if (!action) return;
        
        // Vérification du cooldown
        if (action.lastUsed && Date.now() - action.lastUsed < action.cooldown) {
            return;
        }
        
        // Calcul des gains pour chaque ressource
        let gains = [];
        let totalMessage = '';
        
        // Euros (peut être 0 pour certaines nouvelles actions)
        if (action.euros && typeof action.euros === 'object') {
            const euroGain = Math.floor(Math.random() * (action.euros.max - action.euros.min + 1)) + action.euros.min;
            if (euroGain > 0) {
                this.addEuros(euroGain);
                gains.push(`+${euroGain}€`);
            }
        } else if (action.max > action.min) {
            const euroGain = Math.floor(Math.random() * (action.max - action.min + 1)) + action.min;
            if (euroGain > 0) {
                this.addEuros(euroGain);
                gains.push(`+${euroGain}€`);
            }
        }
        
        // Réputation
        if (action.reputation && action.reputation > 0) {
            this.addReputation(action.reputation);
            gains.push(`+${action.reputation} rép`);
        }
        
        // Matériaux
        if (action.materials && typeof action.materials === 'object') {
            const matGain = Math.floor(Math.random() * (action.materials.max - action.materials.min + 1)) + action.materials.min;
            if (matGain !== 0) {
                this.addMaterials(matGain);
                gains.push(`${matGain > 0 ? '+' : ''}${matGain} 🔧`);
            }
        }
        
        // Nouvelles ressources
        if (action.savoirFaire && typeof action.savoirFaire === 'object') {
            const sfGain = Math.floor(Math.random() * (action.savoirFaire.max - action.savoirFaire.min + 1)) + action.savoirFaire.min;
            this.addSavoirFaire(sfGain);
            gains.push(`+${sfGain} 🎨`);
        }
        
        if (action.influence && action.influence > 0) {
            if (typeof action.influence === 'object') {
                const infGain = Math.floor(Math.random() * (action.influence.max - action.influence.min + 1)) + action.influence.min;
                this.addInfluence(infGain);
                gains.push(`+${infGain} 🎭`);
            } else {
                this.addInfluence(action.influence);
                gains.push(`+${action.influence} 🎭`);
            }
        }
        
        if (action.contacts && typeof action.contacts === 'object') {
            const contGain = Math.floor(Math.random() * (action.contacts.max - action.contacts.min + 1)) + action.contacts.min;
            this.addContacts(contGain);
            gains.push(`+${contGain} 🤝`);
        } else if (action.contacts && action.contacts > 0) {
            this.addContacts(action.contacts);
            gains.push(`+${action.contacts} 🤝`);
        }
        
        if (action.prestige && typeof action.prestige === 'object') {
            const presGain = Math.floor(Math.random() * (action.prestige.max - action.prestige.min + 1)) + action.prestige.min;
            this.addPrestige(presGain);
            gains.push(`+${presGain} 👑`);
        }
        
        // Cooldown
        if (action.cooldown > 0) {
            action.lastUsed = Date.now();
            this.disableActionTemporarily(actionType, action.cooldown);
        }
        
        // Statistiques
        this.gameState.stats.totalClicks++;
        
        // Animation de gain (premier gain seulement pour l'animation)
        if (gains.length > 0) {
            this.showGainAnimation(event, gains[0]);
        }
        
        // Son et feedback
        totalMessage = gains.join(', ');
        this.showNotification(totalMessage || 'Action effectuée', 'success');
        
        this.updateUI();
        this.checkUnlocks();
    }
    
    disableActionTemporarily(actionType, duration) {
        const btn = document.querySelector(`[data-action="${actionType}"]`);
        const originalText = btn.innerHTML;
        
        btn.classList.add('locked');
        btn.style.opacity = '0.5';
        
        let timeLeft = duration / 1000;
        const interval = setInterval(() => {
            btn.innerHTML = `<span class="action-icon">${btn.querySelector('.action-icon').textContent}</span>
                           <div class="action-info">
                               <h3>Cooldown: ${timeLeft}s</h3>
                           </div>`;
            timeLeft--;
            
            if (timeLeft < 0) {
                clearInterval(interval);
                btn.innerHTML = originalText;
                btn.classList.remove('locked');
                btn.style.opacity = '1';
            }
        }, 1000);
    }
    
    // ===== GESTION DES RESSOURCES =====
    addEuros(amount) {
        const gain = Math.floor(amount * this.gameState.incomeMultiplier);
        this.gameState.euros += gain;
        this.gameState.totalEarned += gain;
    }
    
    addReputation(amount) {
        this.gameState.reputation += amount;
    }
    
    addMaterials(amount) {
        this.gameState.materials += amount;
    }
    
    addInfluence(amount) {
        this.gameState.influence += amount;
    }
    
    addSavoirFaire(amount) {
        this.gameState.savoirFaire += amount;
    }
    
    addContacts(amount) {
        this.gameState.contacts += amount;
    }
    
    addPrestige(amount) {
        this.gameState.prestige += amount;
    }
    
    canAfford(cost) {
        return (cost.euros || 0) <= this.gameState.euros &&
               (cost.materials || 0) <= this.gameState.materials &&
               (cost.reputation || 0) <= this.gameState.reputation &&
               (cost.influence || 0) <= this.gameState.influence &&
               (cost.savoirFaire || 0) <= this.gameState.savoirFaire &&
               (cost.contacts || 0) <= this.gameState.contacts &&
               (cost.prestige || 0) <= this.gameState.prestige;
    }
    
    spend(cost) {
        if (!this.canAfford(cost)) return false;
        
        this.gameState.euros -= (cost.euros || 0);
        this.gameState.materials -= (cost.materials || 0);
        this.gameState.reputation -= (cost.reputation || 0);
        this.gameState.influence -= (cost.influence || 0);
        this.gameState.savoirFaire -= (cost.savoirFaire || 0);
        this.gameState.contacts -= (cost.contacts || 0);
        this.gameState.prestige -= (cost.prestige || 0);
        return true;
    }
    
    // ===== GESTION DES BOUTONS UPGRADES =====
    bindUpgradeButtons() {
        // Cette fonction sera appelée après chaque update de l'interface
        // pour s'assurer que tous les boutons d'upgrade fonctionnent
        const upgradeButtons = document.querySelectorAll('.buy-btn:not(.disabled)');
        upgradeButtons.forEach(btn => {
            // Supprimer les anciens event listeners
            btn.replaceWith(btn.cloneNode(true));
        });
        
        // Re-bind les event listeners
        document.querySelectorAll('.upgrade-item').forEach(item => {
            const buyBtn = item.querySelector('.buy-btn');
            if (buyBtn && !buyBtn.classList.contains('disabled')) {
                const upgradeType = this.getUpgradeTypeFromElement(item);
                if (upgradeType) {
                    buyBtn.addEventListener('click', () => {
                        this.buyUpgrade(upgradeType);
                    });
                }
            }
        });
    }
    
    // ===== SYSTÈME D'UPGRADES =====
    buyUpgrade(upgradeType) {
        const upgrade = this.upgrades[upgradeType];
        if (!upgrade || !this.canAfford(upgrade.cost)) return;
        
        if (this.spend(upgrade.cost)) {
            // Mapping correct entre les upgrade types et les building names
            const buildingMapping = {
                'caravan': 'caravans',  // caravan upgrade -> caravans building
                'chapiteau': 'chapiteau',
                'atelier': 'atelier', 
                'orchestre': 'orchestre',
                'garage': 'garage'
            };
            
            const buildingName = buildingMapping[upgradeType];
            this.gameState.buildings[buildingName]++;
            this.gameState.stats.totalBuildings++;
            
            // Debug: Log pour vérifier l'achat
            console.log(`Achat: ${upgradeType} -> ${buildingName}. Nouveau total: ${this.gameState.buildings[buildingName]}`);
            
            // Effet spécifique selon l'upgrade
            switch(upgradeType) {
                case 'caravan':
                    this.gameState.population++;
                    if (this.gameState.population % 3 === 0) {
                        this.gameState.campLevel++;
                    }
                    break;
                    
                case 'chapiteau':
                case 'atelier':
                case 'orchestre':
                case 'garage':
                    this.gameState.incomePerSecond += upgrade.baseIncome * this.gameState.incomeMultiplier;
                    break;
            }
            
            // Augmentation du coût
            upgrade.cost.euros = Math.floor(upgrade.cost.euros * 1.5);
            if (upgrade.cost.materials) {
                upgrade.cost.materials = Math.floor(upgrade.cost.materials * 1.3);
            }
            if (upgrade.cost.reputation) {
                upgrade.cost.reputation = Math.floor(upgrade.cost.reputation * 1.2);
            }
            
            this.showNotification(`${upgradeType} acheté!`, 'success');
            this.updateUI();
            this.checkUnlocks();
            this.updateCampVisualization();
            
            // Re-bind les boutons après l'achat
            setTimeout(() => {
                this.bindUpgradeButtons();
            }, 100);
        }
    }
    
    // ===== DÉBLOCAGES =====
    checkUnlocks() {
        // Actions
        Object.keys(this.actions).forEach(actionType => {
            const action = this.actions[actionType];
            if (action.unlockReq <= this.gameState.reputation && 
                !this.gameState.unlockedActions.includes(actionType)) {
                this.unlockAction(actionType);
            }
        });
        
        // Upgrades
        Object.keys(this.upgrades).forEach(upgradeType => {
            const upgrade = this.upgrades[upgradeType];
            if (!upgrade.unlocked) {
                let canUnlock = true;
                
                if (upgrade.unlockReq && this.gameState.campLevel < upgrade.unlockReq) {
                    canUnlock = false;
                }
                
                if (upgrade.requiresBuilding && 
                    this.gameState.buildings[upgrade.requiresBuilding] === 0) {
                    canUnlock = false;
                }
                
                if (canUnlock) {
                    upgrade.unlocked = true;
                    this.showNotification(`Nouveau déblocage: ${upgradeType}!`, 'success');
                    
                    // Mettre à jour immédiatement l'interface pour ce déblocage
                    this.updateUpgradeVisibility();
                }
            }
        });
        
        // Prestige
        const prestigeBtn = document.getElementById('prestige-btn');
        if (this.gameState.totalEarned >= 50000) {
            prestigeBtn.classList.remove('disabled');
            prestigeBtn.textContent = 'Nouveau Territoire!';
        }
    }
    
    unlockAction(actionType) {
        this.gameState.unlockedActions.push(actionType);
        const btn = document.querySelector(`[data-action="${actionType}"]`);
        if (btn) {
            btn.classList.remove('locked');
            btn.addEventListener('click', (e) => {
                this.performAction(actionType, e);
            });
        }
        this.showNotification(`Nouvelle activité débloquée: ${actionType}!`, 'success');
    }
    
    // ===== VISUALISATION DU CAMP =====
    updateCampVisualization() {
        console.log('Mise à jour visualisation camp. Buildings:', this.gameState.buildings);
        const campGrid = document.getElementById('camp-grid');
        campGrid.innerHTML = '';
        
        // Roulotte de base
        for (let i = 0; i < this.gameState.buildings.caravans; i++) {
            const caravan = document.createElement('div');
            caravan.className = 'camp-spot floating';
            caravan.innerHTML = `
                <span class="camp-icon">🚐</span>
                <p>Caravane ${i + 1}</p>
            `;
            campGrid.appendChild(caravan);
        }
        
        // Autres bâtiments avec comptage
        for (let i = 0; i < this.gameState.buildings.chapiteau; i++) {
            const chapiteau = document.createElement('div');
            chapiteau.className = 'camp-spot floating';
            chapiteau.innerHTML = `
                <span class="camp-icon">🎪</span>
                <p>Chapiteau ${i + 1}</p>
            `;
            campGrid.appendChild(chapiteau);
        }
        
        for (let i = 0; i < this.gameState.buildings.atelier; i++) {
            const atelier = document.createElement('div');
            atelier.className = 'camp-spot floating';
            atelier.innerHTML = `
                <span class="camp-icon">🛠️</span>
                <p>Atelier ${i + 1}</p>
            `;
            campGrid.appendChild(atelier);
        }
        
        for (let i = 0; i < this.gameState.buildings.orchestre; i++) {
            const orchestre = document.createElement('div');
            orchestre.className = 'camp-spot floating';
            orchestre.innerHTML = `
                <span class="camp-icon">🎵</span>
                <p>Orchestre ${i + 1}</p>
            `;
            campGrid.appendChild(orchestre);
        }
        
        for (let i = 0; i < this.gameState.buildings.garage; i++) {
            const garage = document.createElement('div');
            garage.className = 'camp-spot floating';
            garage.innerHTML = `
                <span class="camp-icon">🔧</span>
                <p>Garage ${i + 1}</p>
            `;
            campGrid.appendChild(garage);
        }
        
        // Nouveaux bâtiments avancés
        for (let i = 0; i < this.gameState.buildings.ecoleMusique; i++) {
            const ecole = document.createElement('div');
            ecole.className = 'camp-spot floating';
            ecole.innerHTML = `
                <span class="camp-icon">🎼</span>
                <p>École Musique ${i + 1}</p>
            `;
            campGrid.appendChild(ecole);
        }
        
        for (let i = 0; i < this.gameState.buildings.bureauCourtage; i++) {
            const bureau = document.createElement('div');
            bureau.className = 'camp-spot floating';
            bureau.innerHTML = `
                <span class="camp-icon">💼</span>
                <p>Bureau Courtage ${i + 1}</p>
            `;
            campGrid.appendChild(bureau);
        }
        
        for (let i = 0; i < this.gameState.buildings.salleFetes; i++) {
            const salle = document.createElement('div');
            salle.className = 'camp-spot floating';
            salle.innerHTML = `
                <span class="camp-icon">🎉</span>
                <p>Salle Fêtes ${i + 1}</p>
            `;
            campGrid.appendChild(salle);
        }
        
        for (let i = 0; i < this.gameState.buildings.forgeArtisanale; i++) {
            const forge = document.createElement('div');
            forge.className = 'camp-spot floating';
            forge.innerHTML = `
                <span class="camp-icon">⚒️</span>
                <p>Forge ${i + 1}</p>
            `;
            campGrid.appendChild(forge);
        }
        
        for (let i = 0; i < this.gameState.buildings.reseauContrebande; i++) {
            const reseau = document.createElement('div');
            reseau.className = 'camp-spot floating';
            reseau.innerHTML = `
                <span class="camp-icon">🕵️</span>
                <p>Réseau ${i + 1}</p>
            `;
            campGrid.appendChild(reseau);
        }
        
        for (let i = 0; i < this.gameState.buildings.manegeEquestre; i++) {
            const manege = document.createElement('div');
            manege.className = 'camp-spot floating';
            manege.innerHTML = `
                <span class="camp-icon">🐴</span>
                <p>Manège ${i + 1}</p>
            `;
            campGrid.appendChild(manege);
        }
        
        for (let i = 0; i < this.gameState.buildings.consultationVoyante; i++) {
            const consultation = document.createElement('div');
            consultation.className = 'camp-spot floating';
            consultation.innerHTML = `
                <span class="camp-icon">🔮</span>
                <p>Voyante ${i + 1}</p>
            `;
            campGrid.appendChild(consultation);
        }
        
        for (let i = 0; i < this.gameState.buildings.marcheAuxPuces; i++) {
            const marche = document.createElement('div');
            marche.className = 'camp-spot floating';
            marche.innerHTML = `
                <span class="camp-icon">🛒</span>
                <p>Marché ${i + 1}</p>
            `;
            campGrid.appendChild(marche);
        }
    }
    
    // ===== SYSTÈME DE PRESTIGE =====
    performPrestige() {
        if (this.gameState.totalEarned < 50000) return;
        
        if (confirm('Êtes-vous sûr de vouloir recommencer sur un nouveau territoire? Vous perdrez tout mais gagnerez des bonus permanents!')) {
            // Calcul des bonus
            const newIncomeMultiplier = this.gameState.incomeMultiplier + 0.5;
            const newBuildSpeedMultiplier = this.gameState.buildSpeedMultiplier + 0.25;
            
            // Reset
            this.gameState = new GameState();
            this.gameState.prestigeLevel++;
            this.gameState.incomeMultiplier = newIncomeMultiplier;
            this.gameState.buildSpeedMultiplier = newBuildSpeedMultiplier;
            this.gameState.stats.prestigeCount++;
            
            this.showNotification('Nouveau territoire conquis! Bonus actifs!', 'success');
            this.updateUI();
            this.updateCampVisualization();
            this.saveGame();
        }
    }
    
    // ===== REVENUS PASSIFS =====
    processPassiveIncome() {
        if (this.gameState.incomePerSecond > 0) {
            this.addEuros(this.gameState.incomePerSecond);
        }
    }
    
    // ===== GAINS HORS LIGNE =====
    checkOfflineGains() {
        const now = Date.now();
        const timeDiff = now - this.gameState.lastSave;
        const hoursOffline = timeDiff / (1000 * 60 * 60);
        
        if (hoursOffline > 0.1 && this.gameState.incomePerSecond > 0 && !this.isFirstTime) {
            const offlineEarnings = Math.floor(this.gameState.incomePerSecond * (timeDiff / 1000) * 0.5); // 50% des revenus offline
            
            if (offlineEarnings > 0) {
                document.getElementById('offline-euros').textContent = `${offlineEarnings}€`;
                document.getElementById('offline-modal').classList.add('show');
            }
        }
        
        this.isFirstTime = false;
        this.gameState.lastSave = now;
    }
    
    claimOfflineGains() {
        const amount = parseInt(document.getElementById('offline-euros').textContent.replace('€', ''));
        this.addEuros(amount);
        document.getElementById('offline-modal').classList.remove('show');
        this.updateUI();
        this.showNotification(`+${amount}€ récupérés!`, 'success');
    }
    
    // ===== INTERFACE UTILISATEUR =====
    updateUI() {
        // Stats principales
        document.getElementById('euros').textContent = Math.floor(this.gameState.euros).toLocaleString();
        document.getElementById('reputation').textContent = Math.floor(this.gameState.reputation);
        document.getElementById('materials').textContent = Math.floor(this.gameState.materials);
        document.getElementById('population').textContent = this.gameState.population;
        document.getElementById('income-per-second').textContent = this.gameState.incomePerSecond.toFixed(1);
        
        // Nouvelles ressources (affichage conditionnel)
        document.getElementById('influence').textContent = Math.floor(this.gameState.influence);
        document.getElementById('savoir-faire').textContent = Math.floor(this.gameState.savoirFaire);
        document.getElementById('contacts').textContent = Math.floor(this.gameState.contacts);
        document.getElementById('prestige').textContent = Math.floor(this.gameState.prestige);
        
        // Afficher les ressources avancées si > 0
        const advancedResources = document.querySelectorAll('.advanced-resource');
        advancedResources.forEach((element, index) => {
            const values = [this.gameState.influence, this.gameState.savoirFaire, this.gameState.contacts, this.gameState.prestige];
            if (values[index] > 0) {
                element.style.display = 'block';
            }
        });
        
        // Camp stats
        document.getElementById('camp-level').textContent = this.gameState.campLevel;
        document.getElementById('camp-capacity').textContent = this.gameState.population;
        
        // Actions débloquées
        Object.keys(this.actions).forEach(actionType => {
            const btn = document.querySelector(`[data-action="${actionType}"]`);
            if (btn) {
                if (this.gameState.unlockedActions.includes(actionType)) {
                    btn.classList.remove('locked');
                } else {
                    btn.classList.add('locked');
                }
            }
        });
        
        // Upgrades
        this.updateUpgradeUI();
        
        // Prestige
        const prestigeBtn = document.getElementById('prestige-btn');
        if (this.gameState.totalEarned >= 50000) {
            prestigeBtn.classList.remove('disabled');
            prestigeBtn.textContent = 'Nouveau Territoire!';
        } else {
            prestigeBtn.textContent = `Requis: ${(50000 - this.gameState.totalEarned).toLocaleString()}€ restants`;
        }
        
        // Debug info (peut être retiré en production)
        if (window.location.search.includes('debug')) {
            console.log('Game State:', this.gameState);
            console.log('Camp Level:', this.gameState.campLevel);
            console.log('Upgrades unlocked:', Object.keys(this.upgrades).filter(key => this.upgrades[key].unlocked));
        }
    }
    
    updateUpgradeUI() {
        // Bouton caravane
        const caravanBtn = document.getElementById('buy-caravan');
        const caravanCost = this.upgrades.caravan.cost;
        
        if (this.canAfford(caravanCost)) {
            caravanBtn.classList.remove('disabled');
            caravanBtn.textContent = 'Acheter';
        } else {
            caravanBtn.classList.add('disabled');
            caravanBtn.textContent = 'Pas assez de ressources';
        }
        
        // Mise à jour de tous les autres upgrades
        document.querySelectorAll('.upgrade-item').forEach(item => {
            const upgradeType = this.getUpgradeTypeFromElement(item);
            if (upgradeType && this.upgrades[upgradeType]) {
                const upgrade = this.upgrades[upgradeType];
                const buyBtn = item.querySelector('.buy-btn');
                
                // Mise à jour de la visibilité
                if (upgrade.unlocked) {
                    item.classList.remove('locked');
                    
                    // Mise à jour du bouton
                    if (this.canAfford(upgrade.cost)) {
                        buyBtn.classList.remove('disabled');
                        buyBtn.textContent = 'Acheter';
                    } else {
                        buyBtn.classList.add('disabled');
                        buyBtn.textContent = 'Pas assez de ressources';
                    }
                } else {
                    item.classList.add('locked');
                    buyBtn.classList.add('disabled');
                    
                    // Texte de déblocage
                    if (upgrade.unlockReq) {
                        buyBtn.textContent = `Niveau ${upgrade.unlockReq} requis`;
                    } else if (upgrade.requiresBuilding) {
                        buyBtn.textContent = `${upgrade.requiresBuilding} requis`;
                    }
                }
            }
        });
        
        // Mise à jour des coûts affichés
        document.querySelectorAll('.cost').forEach(costElement => {
            const upgradeItem = costElement.closest('.upgrade-item');
            if (upgradeItem) {
                const upgradeType = this.getUpgradeTypeFromElement(upgradeItem);
                if (upgradeType && this.upgrades[upgradeType]) {
                    const costType = costElement.dataset.costType;
                    if (costType && this.upgrades[upgradeType].cost[costType]) {
                        costElement.textContent = this.upgrades[upgradeType].cost[costType];
                    }
                }
            }
        });
        
        // Re-bind les boutons
        this.bindUpgradeButtons();
    }
    
    updateUpgradeVisibility() {
        // Fonction spéciale pour mettre à jour la visibilité des upgrades
        document.querySelectorAll('.upgrade-item').forEach(item => {
            const upgradeType = this.getUpgradeTypeFromElement(item);
            if (upgradeType && this.upgrades[upgradeType]) {
                const upgrade = this.upgrades[upgradeType];
                if (upgrade.unlocked) {
                    item.classList.remove('locked');
                } else {
                    item.classList.add('locked');
                }
            }
        });
    }
    
    getUpgradeTypeFromElement(element) {
        // Helper pour identifier le type d'upgrade depuis un élément DOM
        const h3Text = element.querySelector('h3').textContent;
        if (h3Text.includes('Caravane')) return 'caravan';
        if (h3Text.includes('Chapiteau')) return 'chapiteau';
        if (h3Text.includes('Atelier')) return 'atelier';
        if (h3Text.includes('Orchestre')) return 'orchestre';
        if (h3Text.includes('Garage')) return 'garage';
        
        // Nouveaux bâtiments
        if (h3Text.includes('École de Musique')) return 'ecoleMusique';
        if (h3Text.includes('Bureau de Courtage')) return 'bureauCourtage';
        if (h3Text.includes('Salle des Fêtes')) return 'salleFetes';
        if (h3Text.includes('Forge Artisanale')) return 'forgeArtisanale';
        if (h3Text.includes('Réseau de Contrebande')) return 'reseauContrebande';
        if (h3Text.includes('Manège Équestre')) return 'manegeEquestre';
        if (h3Text.includes('Consultation Voyante')) return 'consultationVoyante';
        if (h3Text.includes('Marché aux Puces')) return 'marcheAuxPuces';
        
        return null;
    }
    
    // ===== ONGLETS =====
    switchTab(tabName) {
        // Désactiver tous les onglets
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        // Activer le bon onglet
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
        
        this.activeTab = tabName;
    }
    
    // ===== ANIMATIONS ET FEEDBACK =====
    showGainAnimation(event, text) {
        const popup = document.createElement('div');
        popup.className = 'gain-popup';
        popup.textContent = text;
        popup.style.left = event.clientX + 'px';
        popup.style.top = event.clientY + 'px';
        
        document.body.appendChild(popup);
        
        setTimeout(() => {
            document.body.removeChild(popup);
        }, 2000);
    }
    
    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.addEventListener('click', () => {
            notification.remove();
        });
        
        document.getElementById('notifications').appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
    
    // ===== BOUCLE PRINCIPALE =====
    startGameLoop() {
        setInterval(() => {
            this.processPassiveIncome();
            this.processAdvancedResourceGeneration(); // Nouvelles ressources
            this.gameState.stats.timePlayedSeconds++;
            this.updateUI();
        }, 1000);
    }
    
    // ===== SAUVEGARDE =====
    saveGame() {
        this.gameState.lastSave = Date.now();
        localStorage.setItem('campManoucheTycoon', JSON.stringify(this.gameState));
    }
    
    loadGame() {
        const saved = localStorage.getItem('campManoucheTycoon');
        if (saved) {
            const loadedState = JSON.parse(saved);
            
            // Merge avec les valeurs par défaut pour la compatibilité
            this.gameState = Object.assign(new GameState(), loadedState);
            this.isFirstTime = false;
            
            // Recalcul du revenu passif
            this.recalculateIncome();
        }
    }
    
    recalculateIncome() {
        this.gameState.incomePerSecond = 0;
        
        // Bâtiments existants - Revenus en euros
        this.gameState.incomePerSecond += this.gameState.buildings.chapiteau * 2 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.atelier * 5 * this.gameState.incomeMultiplier;  
        this.gameState.incomePerSecond += this.gameState.buildings.orchestre * 10 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.garage * 25 * this.gameState.incomeMultiplier;
        
        // Nouveaux bâtiments - Revenus complexes
        this.gameState.incomePerSecond += this.gameState.buildings.ecoleMusique * 3 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.bureauCourtage * 8 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.salleFetes * 15 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.forgeArtisanale * 12 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.reseauContrebande * 40 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.manegeEquestre * 30 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.consultationVoyante * 5 * this.gameState.incomeMultiplier;
        this.gameState.incomePerSecond += this.gameState.buildings.marcheAuxPuces * 10 * this.gameState.incomeMultiplier;
    }
    
    // Génération passive des nouvelles ressources
    processAdvancedResourceGeneration() {
        // École de Musique → Savoir-faire
        if (this.gameState.buildings.ecoleMusique > 0) {
            this.addSavoirFaire(this.gameState.buildings.ecoleMusique * 2 / 10); // 2 par bâtiment toutes les 10 secondes
        }
        
        // Bureau de Courtage → Contacts + Influence
        if (this.gameState.buildings.bureauCourtage > 0) {
            this.addContacts(this.gameState.buildings.bureauCourtage * 1 / 20);
            this.addInfluence(this.gameState.buildings.bureauCourtage * 0.5 / 20);
        }
        
        // Salle des Fêtes → Influence (mais coûte des euros)
        if (this.gameState.buildings.salleFetes > 0) {
            const cost = this.gameState.buildings.salleFetes * 2;
            if (this.gameState.euros >= cost) {
                this.gameState.euros -= cost;
                this.addInfluence(this.gameState.buildings.salleFetes * 3 / 10);
            }
        }
        
        // Manège Équestre → Prestige
        if (this.gameState.buildings.manegeEquestre > 0) {
            this.addPrestige(this.gameState.buildings.manegeEquestre * 2 / 15);
        }
        
        // Consultation Voyante → Influence + Contacts
        if (this.gameState.buildings.consultationVoyante > 0) {
            this.addInfluence(this.gameState.buildings.consultationVoyante * 1 / 10);
            this.addContacts(this.gameState.buildings.consultationVoyante * 1 / 15);
        }
        
        // Réseau de Contrebande → Événements risqués
        if (this.gameState.buildings.reseauContrebande > 0) {
            // 10% de chance par seconde d'événement (positif ou négatif)
            if (Math.random() < 0.1 * this.gameState.buildings.reseauContrebande / 100) {
                if (Math.random() < 0.3) { // 30% négatif
                    const loss = Math.floor(this.gameState.euros * 0.05);
                    this.gameState.euros = Math.max(0, this.gameState.euros - loss);
                    this.showNotification(`⚠️ Raid! -${loss}€`, 'warning');
                } else { // 70% positif
                    const bonus = Math.floor(100 + Math.random() * 200);
                    this.addEuros(bonus);
                    this.showNotification(`📦 Gros coup! +${bonus}€`, 'success');
                }
            }
        }
    }
}

// ===== LANCEMENT DU JEU =====
document.addEventListener('DOMContentLoaded', () => {
    const game = new CampManoucheTycoon();
    
    // Exposer pour le debugging
    window.game = game;
    
    // Gestion de la fermeture pour sauvegarder
    window.addEventListener('beforeunload', () => {
        game.saveGame();
    });
});
