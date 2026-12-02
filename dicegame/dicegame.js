var dice = [4, 6, 8, 10, 12, 20];
var mode = "easy";
var currentDie = 0;
var wins = 0;
var losses = 0;
var score = 0;
var rolls = 0;
var session = 0;
var high = 0;
var lastRolledDie = null;

// Static vector silhouettes. The number is the actual face, before skill bonuses.
var DIE_SHAPES = {
    4: { outline: "M80 12 150 144H10Z", facets: "M80 12V62M10 144 46 116M150 144 114 116", numberY: 100 },
    6: { outline: "M30 18H130L144 32V128L130 142H30L16 128V32Z", facets: "M30 18 38 32H122L130 18M144 32 128 40V120L144 128M130 142 122 128H38L30 142M16 128 32 120V40L16 32", numberY: 80 },
    8: { outline: "M80 8 148 80 80 152 12 80Z", facets: "M80 8 48 54M148 80 118 106M80 152 48 106M12 80 42 62", numberY: 80 },
    10: { outline: "M80 7 141 47 151 97 80 153 9 97 19 47Z", facets: "M80 7 52 49 19 47M80 7 108 49 141 47M151 97 118 106 80 153 42 106 9 97", numberY: 83 },
    12: { outline: "M57 8H103L140 35 154 80 140 125 103 152H57L20 125 6 80 20 35Z", facets: "M80 30 128 65 110 121H50L32 65ZM57 8 80 30 103 8M140 35 128 65 154 80M140 125 110 121 103 152M57 152 50 121 20 125M6 80 32 65 20 35", numberY: 82 },
    20: { outline: "M80 7 140 42 149 113 80 153 11 113 20 42Z", facets: "M80 30 128 116H32ZM80 7V30M140 42 111 57 149 113 128 116 80 153 32 116 11 113 49 57 20 42M20 42 80 30 140 42", numberY: 85 }
};

function renderDieVisual() {
    var display = document.getElementById("die-display");
    if (!display) return;
    var nextDie = dice[currentDie] || dice[0];
    var sides = lastRolledDie ? lastRolledDie.sides : nextDie;
    var shape = DIE_SHAPES[sides];
    display.dataset.sides = String(sides);
    document.getElementById("die-outline").setAttribute("d", shape.outline);
    document.getElementById("die-facets").setAttribute("d", shape.facets);
    var number = document.getElementById("die-face-number");
    number.textContent = lastRolledDie ? String(lastRolledDie.face) : "—";
    number.setAttribute("y", String(shape.numberY));
    document.getElementById("die-state-label").textContent = lastRolledDie ? "Last roll" : "Ready to roll";
    document.getElementById("die-type-label").textContent = "D" + sides;
    var note = "Your result will appear here.";
    if (lastRolledDie) {
        var bonus = lastRolledDie.total - lastRolledDie.face;
        note = "Result: " + lastRolledDie.total;
        if (bonus > 0) note += " (" + lastRolledDie.face + " + " + bonus + " skill bonus)";
        if (lastRolledDie.rerolled) note += " · After reroll";
    }
    document.getElementById("die-roll-note").textContent = note;
    document.getElementById("die-image-title").textContent = sides + "-sided die, " + (lastRolledDie ? "face " + lastRolledDie.face + ", final result " + lastRolledDie.total : "ready to roll");
    document.getElementById("die-next-roll").textContent = "Next roll: d" + nextDie + " · Need " + nextDie + " or higher";
    document.getElementById("roll-button").textContent = "Roll d" + nextDie;
}

var SKILL_TREE_UNLOCK_ROLLS = 25;
var EASY_MODE_SKILL_POINT_SCORE_RATE = 250;
var NORMAL_MODE_SKILL_POINT_SCORE_RATE = 100;
var SKILLS = [
    { id: "luckyEdge", name: "Lucky Edge", cost: 1, description: "15% chance to add +1 to your roll", type: "root" },
    { id: "sharperEdge", name: "Sharper Edge", cost: 1, description: "Lucky Edge trigger chance +5% (20% chance for +1)", type: "branch", parentSkill: "luckyEdge", branchGroup: "luckyEdgeBranch" },
    { id: "heavyEdge", name: "Heavy Edge", cost: 1, description: "Lucky Edge adds +2 instead of +1 (15% chance)", type: "branch", parentSkill: "luckyEdge", branchGroup: "luckyEdgeBranch" },
    { id: "keenEdge", name: "Keen Edge", cost: 1, description: "Sharper Edge improves Lucky Edge to 30% chance for +1", type: "branch", parentSkill: "sharperEdge" },
    { id: "brutalEdge", name: "Brutal Edge", cost: 1, description: "Heavy Edge becomes 15% chance for +3", type: "branch", parentSkill: "heavyEdge", branchGroup: "heavyEdgeTier3" },
    { id: "reliableEdge", name: "Reliable Edge", cost: 1, description: "Heavy Edge becomes 20% chance for +2", type: "branch", parentSkill: "heavyEdge", branchGroup: "heavyEdgeTier3" },
    { id: "momentum", name: "Momentum", cost: 2, description: "+10% score from rolls", type: "root" },
    { id: "greaterMomentum", name: "Greater Momentum", cost: 1, description: "Momentum bonus +5% (total +15% score)", type: "branch", parentSkill: "momentum", branchGroup: "momentumBranch" },
    { id: "criticalMomentum", name: "Critical Momentum", cost: 1, description: "1% chance to double roll score (keeps Momentum +10%)", type: "branch", parentSkill: "momentum", branchGroup: "momentumBranch" },
    { id: "overflowMomentum", name: "Overflow Momentum", cost: 1, description: "Greater Momentum adds +5% more score (total +20%)", type: "branch", parentSkill: "greaterMomentum" },
    { id: "burstMomentum", name: "Burst Momentum", cost: 1, description: "5% chance to add +3 to your roll", type: "branch", parentSkill: "criticalMomentum", branchGroup: "criticalMomentumTier3" },
    { id: "deadlyMomentum", name: "Deadly Momentum", cost: 1, description: "Critical Momentum multiplier increases to 2.2x", type: "branch", parentSkill: "criticalMomentum", branchGroup: "criticalMomentumTier3" },
    { id: "secondChance", name: "Second Chance", cost: 3, description: "10% chance to reroll once after a failed roll", type: "root" },
    { id: "saferChance", name: "Safer Chance", cost: 1, description: "Second Chance trigger chance +5% (15% total)", type: "branch", parentSkill: "secondChance", branchGroup: "secondChanceBranch" },
    { id: "echoChance", name: "Echo Chance", cost: 1, description: "1% chance for one extra reroll if Second Chance reroll also fails", type: "branch", parentSkill: "secondChance", branchGroup: "secondChanceBranch" },
    { id: "steadierChance", name: "Steadier Chance", cost: 1, description: "Safer Chance improves Second Chance to 25% reroll chance", type: "branch", parentSkill: "saferChance" },
    { id: "tripleEcho", name: "Triple Echo", cost: 1, description: "After Echo Chance reroll fails, 5% chance for one final reroll", type: "branch", parentSkill: "echoChance", branchGroup: "echoChanceTier3" },
    { id: "doubleRoll", name: "Double Roll", cost: 1, description: "15% chance to roll two rerolls and keep the better result", type: "branch", parentSkill: "echoChance", branchGroup: "echoChanceTier3" }
];

var ROLL_COOLDOWN_MS = 320;
var isRollCoolingDown = false;
var SKILL_GRAPH_NODE_WIDTH = 148;
var SKILL_GRAPH_NODE_HEIGHT = 92;
var SKILL_GRAPH_WIDTH = 552;
var SKILL_GRAPH_HEIGHT = 480;
var selectedSkillId = null;
var SKILL_GRAPH_LAYOUT = {};
var skillTreeBranchId = "luckyEdge";
var skillTreeView = window.matchMedia("(max-width: 600px)").matches ? "list" : "graph";
var skillTreeManualView = false;
var skillTreeZoom = 1;
var skillTreePreviousOverflow = "";
var skillTreeDragging = false;

function buildSkillGraphLayout() {
    return {
        luckyEdge: { x: 202, y: 26 },
        sharperEdge: { x: 104, y: 180 },
        heavyEdge: { x: 300, y: 180 },
        keenEdge: { x: 6, y: 354 },
        brutalEdge: { x: 202, y: 354 },
        reliableEdge: { x: 398, y: 354 },

        momentum: { x: 202, y: 26 },
        greaterMomentum: { x: 104, y: 180 },
        criticalMomentum: { x: 300, y: 180 },
        overflowMomentum: { x: 6, y: 354 },
        burstMomentum: { x: 202, y: 354 },
        deadlyMomentum: { x: 398, y: 354 },

        secondChance: { x: 202, y: 26 },
        saferChance: { x: 104, y: 180 },
        echoChance: { x: 300, y: 180 },
        steadierChance: { x: 6, y: 354 },
        tripleEcho: { x: 202, y: 354 },
        doubleRoll: { x: 398, y: 354 }
    };
}

var progression = loadProgression();
var debugState = {
    enabled: false,
    forcedNextRoll: null,
    forcedSkillTrigger: false
};

function getDefaultProgression() {
    return {
        totalRolls: 0,
        lifetimeScoreForSkillPoints: 0,
        skillPoints: 0,
        spentSkillPoints: 0,
        ownedSkills: []
    };
}

function migrateLegacySkillId(skillId) {
    if (skillId === "weightedToss") {
        return "momentum";
    }

    return skillId;
}

function loadProgression() {
    var savedProgression = localStorage.getItem("diceGameProgression");
    if (!savedProgression) {
        return getDefaultProgression();
    }

    try {
        var parsed = JSON.parse(savedProgression);
        var progressionState = {
            totalRolls: typeof parsed.totalRolls === "number" ? parsed.totalRolls : 0,
            lifetimeScoreForSkillPoints: typeof parsed.lifetimeScoreForSkillPoints === "number" ? parsed.lifetimeScoreForSkillPoints : 0,
            skillPoints: typeof parsed.skillPoints === "number" ? parsed.skillPoints : 0,
            spentSkillPoints: typeof parsed.spentSkillPoints === "number" ? parsed.spentSkillPoints : 0,
            ownedSkills: Array.isArray(parsed.ownedSkills) ? parsed.ownedSkills.map(migrateLegacySkillId) : []
        };

        if ((!parsed.ownedSkills || parsed.ownedSkills.length === 0) && Array.isArray(parsed.unlockedSkills) && parsed.unlockedSkills.length > 0) {
            progressionState.ownedSkills = parsed.unlockedSkills.map(migrateLegacySkillId).filter(function (skillId) {
                return !!getSkillById(skillId);
            });
            progressionState.spentSkillPoints = progressionState.ownedSkills.reduce(function (total, skillId) {
                var skill = getSkillById(skillId);
                return total + (skill ? skill.cost : 0);
            }, 0);
        }

        return progressionState;
    } catch (error) {
        return getDefaultProgression();
    }
}

function saveProgression() {
    localStorage.setItem("diceGameProgression", JSON.stringify(progression));
}

function getSkillById(skillId) {
    return SKILLS.find(function (skill) {
        return skill.id === skillId;
    });
}

function isSkillOwned(skillId) {
    return progression.ownedSkills.indexOf(skillId) !== -1;
}

function getOwnedSkillInBranchGroup(branchGroup) {
    return progression.ownedSkills.find(function (ownedSkillId) {
        var skill = getSkillById(ownedSkillId);
        return skill && skill.branchGroup === branchGroup;
    }) || null;
}

function isSkillLockedByBranchChoice(skillId) {
    var skill = getSkillById(skillId);
    if (!skill || !skill.branchGroup) {
        return false;
    }

    var ownedBranchSkillId = getOwnedSkillInBranchGroup(skill.branchGroup);
    return !!ownedBranchSkillId && ownedBranchSkillId !== skillId;
}

function normalizeProgression() {
    progression.totalRolls = Math.max(0, Number(progression.totalRolls) || 0);
    progression.lifetimeScoreForSkillPoints = Math.max(0, Number(progression.lifetimeScoreForSkillPoints) || 0);
    progression.skillPoints = Math.max(0, Number(progression.skillPoints) || 0);
    progression.spentSkillPoints = Math.max(0, Number(progression.spentSkillPoints) || 0);

    progression.ownedSkills = (Array.isArray(progression.ownedSkills) ? progression.ownedSkills : []).filter(function (skillId, index, list) {
        return !!getSkillById(skillId) && list.indexOf(skillId) === index;
    });

    progression.ownedSkills = progression.ownedSkills.filter(function (skillId) {
        var skill = getSkillById(skillId);
        if (!skill || !skill.parentSkill) {
            return true;
        }

        return progression.ownedSkills.indexOf(skill.parentSkill) !== -1;
    });

    var ownedBranchByGroup = {};
    progression.ownedSkills = progression.ownedSkills.filter(function (skillId) {
        var skill = getSkillById(skillId);
        if (!skill || !skill.branchGroup) {
            return true;
        }

        if (ownedBranchByGroup[skill.branchGroup]) {
            return false;
        }

        ownedBranchByGroup[skill.branchGroup] = skillId;
        return true;
    });

    var minimumSpentFromOwned = progression.ownedSkills.reduce(function (total, skillId) {
        var skill = getSkillById(skillId);
        return total + (skill ? skill.cost : 0);
    }, 0);

    if (progression.spentSkillPoints < minimumSpentFromOwned) {
        progression.spentSkillPoints = minimumSpentFromOwned;
    }

}

function getSkillPointRateForMode(gameMode) {
    return gameMode === "normal" ? NORMAL_MODE_SKILL_POINT_SCORE_RATE : EASY_MODE_SKILL_POINT_SCORE_RATE;
}

function awardSkillPointsFromScoreGain(scoreGained) {
    var safeGain = Math.max(0, Math.floor(Number(scoreGained) || 0));
    if (safeGain <= 0) {
        return 0;
    }

    var previousLifetimeScore = progression.lifetimeScoreForSkillPoints;
    var currentLifetimeScore = previousLifetimeScore + safeGain;
    var skillPointRate = getSkillPointRateForMode(mode);
    var previousSkillPointTotal = Math.floor(previousLifetimeScore / skillPointRate);
    var nextSkillPointTotal = Math.floor(currentLifetimeScore / skillPointRate);
    var pointsEarned = Math.max(0, nextSkillPointTotal - previousSkillPointTotal);

    progression.lifetimeScoreForSkillPoints = currentLifetimeScore;
    if (pointsEarned > 0) {
        progression.skillPoints += pointsEarned;
    }

    normalizeProgression();
    saveProgression();

    return pointsEarned;
}

function setRunCompleteMessage(message) {
    var runCompleteMessage = document.getElementById("run-complete-message");
    if (runCompleteMessage) {
        runCompleteMessage.innerHTML = message;
    }
}

function getModeLabel() {
    return mode === "normal" ? "Normal" : "Easy";
}

function setStatusMessage(message, tone) {
    var statusMessage = document.getElementById("status-message");
    if (!statusMessage) {
        return;
    }

    statusMessage.innerHTML = message;
    statusMessage.className = "";
    if (tone) {
        statusMessage.classList.add("status-" + tone);
    }
}

function updateGameDisplay(rollMessage) {
    renderDieVisual();
    document.getElementById("mode").innerHTML = "Current mode: " + getModeLabel();
    document.getElementById("roll").innerHTML = rollMessage || "Required roll: " + dice[currentDie];
    document.getElementById("score").innerHTML = "Score: " + score;
    document.getElementById("total").innerHTML = "Rolls: " + rolls;
    document.getElementById("session").innerHTML = "Session Rolls: " + session;
    document.getElementById("wins").innerHTML = "wins: " + wins;
    document.getElementById("losses").innerHTML = mode === "normal" ? "losses: " + losses : "";
    document.getElementById("high").innerHTML = mode === "normal" ? "Highest Die rolled: " + dice[high] : "";
}

function toggleInfoPanel() {
    var infoPanel = document.getElementById("info-panel");
    var infoButton = document.getElementById("info-toggle");
    if (!infoPanel || !infoButton) {
        return;
    }

    var opening = infoPanel.style.display === "none";
    infoPanel.style.display = opening ? "block" : "none";
    infoButton.setAttribute("aria-expanded", opening ? "true" : "false");
}

function triggerRollCooldown() {
    var rollButton = document.getElementById("roll-button");
    isRollCoolingDown = true;
    if (rollButton) {
        rollButton.disabled = true;
    }

    window.setTimeout(function () {
        isRollCoolingDown = false;
        if (rollButton) {
            rollButton.disabled = false;
        }
    }, ROLL_COOLDOWN_MS);
}

function completeRun() {
    var finalScore = score;

    wins += 1;
    setRunCompleteMessage("Run complete! Skill points are now earned continuously from score during each run.");
    setStatusMessage("Run complete! Start another run to keep earning score-based skill points.", "success");
    submitScore(finalScore, { automatic: true });

    currentDie = 0;
    rolls = 0;
    session = 0;
    losses = 0;
    high = 0;
    score = 0;

    updateGameDisplay();
    updateSkillTreeUI();
}

function canBuySkill(skillId) {
    var skill = getSkillById(skillId);
    if (!skill || isSkillOwned(skillId)) {
        return false;
    }

    if (skill.parentSkill && !isSkillOwned(skill.parentSkill)) {
        return false;
    }

    if (isSkillLockedByBranchChoice(skillId)) {
        return false;
    }

    return progression.skillPoints >= skill.cost;
}

function buySkill(skillId) {
    var skill = getSkillById(skillId);
    if (!skill || !canBuySkill(skillId)) {
        return;
    }

    progression.ownedSkills.push(skillId);
    progression.skillPoints = Math.max(0, progression.skillPoints - skill.cost);
    progression.spentSkillPoints += skill.cost;
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    setDevStatus("Purchased " + skill.name + " for " + skill.cost + " skill point(s).");
}

function toggleSkillTree() {
    var panel = document.getElementById("skill-tree-panel");
    if (panel.open) {
        panel.close();
        return;
    }
    if (progression.totalRolls < SKILL_TREE_UNLOCK_ROLLS) {
        return;
    }
    skillTreePreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.showModal();
    document.getElementById("skill-tree-toggle").setAttribute("aria-expanded", "true");
    updateSkillTreeUI();
    requestAnimationFrame(function () {
        fitSkillTree();
        focusSelectedSkill();
    });
}

function isSkillTreePanelOpen() {
    var panel = document.getElementById("skill-tree-panel");
    return !!panel && panel.open;
}

function scrollSkillTreeBy(deltaX, deltaY) {
    var viewport = document.getElementById("skill-tree-viewport");
    if (viewport) {
        viewport.scrollBy({ left: deltaX, top: deltaY, behavior: "auto" });
    }
}

function getSkillRootId(skillId) {
    var skill = getSkillById(skillId);
    while (skill && skill.parentSkill) {
        skill = getSkillById(skill.parentSkill);
    }
    return skill ? skill.id : null;
}

function getVisibleSkills() {
    return SKILLS.filter(function (skill) {
        return getSkillRootId(skill.id) === skillTreeBranchId;
    });
}

function getSkillStatusInfo(skill) {
    if (isSkillOwned(skill.id)) {
        return { label: "Owned", stateClass: "owned", message: "This skill is active and already owned.", canBuy: false };
    }
    var ancestor = skill;
    while (ancestor) {
        if (isSkillLockedByBranchChoice(ancestor.id)) {
            var chosen = getSkillById(getOwnedSkillInBranchGroup(ancestor.branchGroup));
            return {
                label: "Path closed", stateClass: "branch-locked", canBuy: false,
                message: "You chose " + chosen.name + ". This alternative path is unavailable."
            };
        }
        ancestor = ancestor.parentSkill ? getSkillById(ancestor.parentSkill) : null;
    }
    if (skill.parentSkill && !isSkillOwned(skill.parentSkill)) {
        return {
            label: "Requires parent", stateClass: "locked", canBuy: false,
            message: "Buy " + getSkillById(skill.parentSkill).name + " first."
        };
    }
    if (canBuySkill(skill.id)) {
        return { label: "Available", stateClass: "available", message: "This skill is available to buy.", canBuy: true };
    }
    var needed = skill.cost - progression.skillPoints;
    return {
        label: "Need " + needed + " point" + (needed === 1 ? "" : "s"), stateClass: "locked", canBuy: false,
        message: "Earn " + needed + " more skill point" + (needed === 1 ? "" : "s") + " to buy this skill."
    };
}

function setSkillTreeView(view, manual) {
    skillTreeView = view === "list" ? "list" : "graph";
    if (manual) skillTreeManualView = true;
    var container = document.getElementById("skills-container");
    container.dataset.view = skillTreeView;
    document.getElementById("skill-tree-panel").dataset.view = skillTreeView;
    document.getElementById("skill-tree-viewport").hidden = skillTreeView !== "graph";
    document.getElementById("skill-tree-list").hidden = skillTreeView !== "list";
    var controls = document.getElementById("skill-tree-graph-controls");
    if (controls) controls.hidden = skillTreeView !== "graph";
    document.querySelectorAll("[data-skill-view]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.skillView === skillTreeView));
    });
    if (isSkillTreePanelOpen() && skillTreeView === "graph") {
        requestAnimationFrame(fitSkillTree);
    }
}

function setSkillTreeBranch(branchId) {
    var skill = getSkillById(branchId);
    if (!skill || skill.parentSkill) return;
    skillTreeBranchId = branchId;
    selectedSkillId = branchId;
    renderSkills();
    document.getElementById("skill-tree-list").scrollTop = 0;
    requestAnimationFrame(fitSkillTree);
}

function setSkillTreeZoom(zoom, preserveCenter) {
    var viewport = document.getElementById("skill-tree-viewport");
    var canvas = document.getElementById("skill-tree-canvas");
    var stage = document.getElementById("skill-tree-stage");
    if (!viewport || !canvas || !stage) return;
    var oldZoom = skillTreeZoom;
    var centerX = (viewport.scrollLeft + viewport.clientWidth / 2 - stage.offsetLeft) / oldZoom;
    var centerY = (viewport.scrollTop + viewport.clientHeight / 2 - stage.offsetTop) / oldZoom;
    skillTreeZoom = Math.max(0.5, Math.min(1.5, zoom));
    stage.style.width = SKILL_GRAPH_WIDTH * skillTreeZoom + "px";
    stage.style.height = SKILL_GRAPH_HEIGHT * skillTreeZoom + "px";
    canvas.style.transform = "scale(" + skillTreeZoom + ")";
    var label = document.getElementById("skill-tree-zoom-label");
    if (label) label.textContent = Math.round(skillTreeZoom * 100) + "%";
    document.getElementById("skill-tree-zoom-out").disabled = skillTreeZoom <= 0.5;
    document.getElementById("skill-tree-zoom-in").disabled = skillTreeZoom >= 1.5;
    if (preserveCenter) {
        viewport.scrollLeft = centerX * skillTreeZoom + stage.offsetLeft - viewport.clientWidth / 2;
        viewport.scrollTop = centerY * skillTreeZoom + stage.offsetTop - viewport.clientHeight / 2;
    }
}

function fitSkillTree() {
    if (!isSkillTreePanelOpen() || skillTreeView !== "graph") return;
    var viewport = document.getElementById("skill-tree-viewport");
    var zoom = Math.min(1, (viewport.clientWidth - 20) / SKILL_GRAPH_WIDTH, (viewport.clientHeight - 20) / SKILL_GRAPH_HEIGHT);
    setSkillTreeZoom(zoom, false);
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
}

function getPreferredSkillFocusId() {
    return selectedSkillId || skillTreeBranchId;
}

function centerSkillTreeOnActiveNode() {
    if (skillTreeView !== "graph") return;
    var viewport = document.getElementById("skill-tree-viewport");
    var stage = document.getElementById("skill-tree-stage");
    var position = SKILL_GRAPH_LAYOUT[getPreferredSkillFocusId()];
    if (!position) return;
    viewport.scrollLeft = stage.offsetLeft + (position.x + SKILL_GRAPH_NODE_WIDTH / 2) * skillTreeZoom - viewport.clientWidth / 2;
    viewport.scrollTop = stage.offsetTop + (position.y + SKILL_GRAPH_NODE_HEIGHT / 2) * skillTreeZoom - viewport.clientHeight / 2;
}

function focusSelectedSkill() {
    var layer = document.getElementById(skillTreeView === "list" ? "skill-tree-list" : "skill-tree-node-layer");
    var node = layer.querySelector('[data-skill-id="' + getPreferredSkillFocusId() + '"]');
    if (node) node.focus({ preventScroll: true });
}

function selectSkill(skillId) {
    if (!getSkillById(skillId)) return;
    selectedSkillId = skillId;
    document.querySelectorAll("#skill-tree-node-layer [data-skill-id], #skill-tree-list [data-skill-id]").forEach(function (node) {
        var selected = node.dataset.skillId === selectedSkillId;
        node.classList.toggle("selected", selected);
        node.setAttribute("aria-pressed", String(selected));
    });
    renderSkillDetailPanel();
}

function renderSkills() {
    if (!isSkillTreePanelOpen()) return;
    var viewport = document.getElementById("skill-tree-viewport");
    var canvas = document.getElementById("skill-tree-canvas");
    var connections = document.getElementById("skill-tree-connections");
    var nodes = document.getElementById("skill-tree-node-layer");
    var list = document.getElementById("skill-tree-list");
    if (!viewport || !canvas || !connections || !nodes || !list) return;
    var focus = document.activeElement;
    var restoreFocus = focus && (focus.matches("[data-skill-id]") || focus.id === "skill-detail-buy-button");
    var left = viewport.scrollLeft, top = viewport.scrollTop, listTop = list.scrollTop;
    SKILL_GRAPH_LAYOUT = buildSkillGraphLayout();
    if (getSkillRootId(selectedSkillId) !== skillTreeBranchId) selectedSkillId = skillTreeBranchId;
    nodes.replaceChildren();
    list.replaceChildren();
    connections.replaceChildren();
    canvas.style.width = SKILL_GRAPH_WIDTH + "px";
    canvas.style.height = SKILL_GRAPH_HEIGHT + "px";
    connections.setAttribute("width", String(SKILL_GRAPH_WIDTH));
    connections.setAttribute("height", String(SKILL_GRAPH_HEIGHT));
    connections.setAttribute("viewBox", "0 0 " + SKILL_GRAPH_WIDTH + " " + SKILL_GRAPH_HEIGHT);
    getVisibleSkills().forEach(function (skill) {
        nodes.appendChild(renderSingleSkillNode(skill, false));
        list.appendChild(renderSingleSkillNode(skill, true));
        if (skill.parentSkill) renderConnectorLine(connections, skill.parentSkill, skill.id);
    });
    document.querySelectorAll("[data-skill-branch]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.skillBranch === skillTreeBranchId));
    });
    setSkillTreeZoom(skillTreeZoom, false);
    renderSkillDetailPanel();
    viewport.scrollLeft = left;
    viewport.scrollTop = top;
    list.scrollTop = listTop;
    if (restoreFocus) focusSelectedSkill();
}

function renderSingleSkillNode(skill, asList) {
    var node = document.createElement("button");
    var status = getSkillStatusInfo(skill);
    node.type = "button";
    node.className = (asList ? "skill-list-node" : "skill-node") + " " + status.stateClass;
    node.dataset.skillId = skill.id;
    node.setAttribute("aria-pressed", String(selectedSkillId === skill.id));
    node.classList.toggle("selected", selectedSkillId === skill.id);
    node.setAttribute("aria-label", skill.name + ", " + status.label + ", " + skill.cost + " skill point" + (skill.cost === 1 ? "" : "s"));
    if (!asList) {
        node.style.left = SKILL_GRAPH_LAYOUT[skill.id].x + "px";
        node.style.top = SKILL_GRAPH_LAYOUT[skill.id].y + "px";
    }
    var name = document.createElement("span");
    name.className = "skill-node-name";
    name.textContent = skill.name;
    var state = document.createElement("span");
    state.className = "skill-node-state";
    state.textContent = status.label + " · " + skill.cost + " SP";
    node.append(name, state);
    if (asList) {
        var depth = skill.parentSkill ? (getSkillById(skill.parentSkill).parentSkill ? 2 : 1) : 0;
        node.classList.add("level-" + depth);
        var description = document.createElement("span");
        description.className = "skill-list-description";
        description.textContent = skill.description;
        var parent = document.createElement("span");
        parent.className = "skill-list-parent";
        parent.textContent = skill.parentSkill ? "Requires " + getSkillById(skill.parentSkill).name : "Starting skill";
        node.append(description, parent);
    }
    node.addEventListener("focus", function () { selectSkill(skill.id); });
    node.addEventListener("click", function () {
        if (!skillTreeDragging) selectSkill(skill.id);
    });
    return node;
}

function renderSkillDetailPanel() {
    var detail = document.getElementById("skill-detail-panel");
    var skill = getSkillById(selectedSkillId);
    if (!detail || !skill) return;
    var selectionChanged = detail.dataset.skillId !== skill.id;
    detail.dataset.skillId = skill.id;
    var status = getSkillStatusInfo(skill);
    var html = '<p class="skill-detail-eyebrow">' + getSkillById(skillTreeBranchId).name + ' path</p>' +
        "<h4>" + skill.name + "</h4><p>" + skill.description + "</p>" +
        '<p class="skill-detail-cost"><strong>' + skill.cost + " skill point" + (skill.cost === 1 ? "" : "s") + "</strong> · " + status.label + "</p>";
    if (skill.parentSkill) html += "<p>Requires <strong>" + getSkillById(skill.parentSkill).name + "</strong>.</p>";
    if (skill.branchGroup) {
        var alternatives = SKILLS.filter(function (candidate) { return candidate.branchGroup === skill.branchGroup && candidate.id !== skill.id; });
        html += '<p class="skill-choice-note">Choose one: ' + [skill.name].concat(alternatives.map(function (s) { return s.name; })).join(" or ") + ". This choice closes the other path.</p>";
    }
    if (status.canBuy) html += '<button id="skill-detail-buy-button" type="button">Buy ' + skill.name + " · " + skill.cost + " SP</button>";
    else html += '<p class="skill-detail-message">' + status.message + "</p>";
    if (skill.parentSkill && !isSkillOwned(skill.parentSkill)) html += '<button id="skill-detail-parent-button" type="button">View ' + getSkillById(skill.parentSkill).name + "</button>";
    detail.innerHTML = html;
    if (selectionChanged) detail.scrollTop = 0;
    var buy = document.getElementById("skill-detail-buy-button");
    if (buy) buy.addEventListener("click", function () { buySkill(skill.id); });
    var parent = document.getElementById("skill-detail-parent-button");
    if (parent) parent.addEventListener("click", function () {
        selectSkill(skill.parentSkill);
        focusSelectedSkill();
        centerSkillTreeOnActiveNode();
    });
}

function renderConnectorLine(svg, parentId, childId) {
    var parent = SKILL_GRAPH_LAYOUT[parentId], child = SKILL_GRAPH_LAYOUT[childId];
    var line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    var x1 = parent.x + SKILL_GRAPH_NODE_WIDTH / 2, y1 = parent.y + SKILL_GRAPH_NODE_HEIGHT;
    var x2 = child.x + SKILL_GRAPH_NODE_WIDTH / 2, y2 = child.y;
    var middle = (y1 + y2) / 2;
    line.setAttribute("d", "M " + x1 + " " + y1 + " C " + x1 + " " + middle + ", " + x2 + " " + middle + ", " + x2 + " " + y2);
    line.setAttribute("fill", "none");
    line.setAttribute("data-parent", parentId);
    line.setAttribute("data-child", childId);
    if (isSkillOwned(parentId) && isSkillOwned(childId)) line.classList.add("path-active");
    else if (getSkillStatusInfo(getSkillById(childId)).stateClass === "branch-locked") line.classList.add("path-disabled");
    svg.appendChild(line);
}

function setupSkillTreeKeyboardNavigation() {
    var panel = document.getElementById("skill-tree-panel");
    var viewport = document.getElementById("skill-tree-viewport");
    document.addEventListener("keydown", function (event) {
        if (!panel.open || event.key !== "Tab") return;
        var focusable = Array.from(panel.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (element) {
            return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
        });
        if (!focusable.length) return;
        var index = focusable.indexOf(document.activeElement);
        if (index === -1 || (event.shiftKey && index === 0) || (!event.shiftKey && index === focusable.length - 1)) {
            event.preventDefault();
            focusable[event.shiftKey ? focusable.length - 1 : 0].focus();
        }
    });
    panel.addEventListener("close", function () {
        document.body.style.overflow = skillTreePreviousOverflow;
        var toggle = document.getElementById("skill-tree-toggle");
        toggle.setAttribute("aria-expanded", "false");
        (toggle.hidden ? document.getElementById("roll-button") : toggle).focus({ preventScroll: true });
    });
    document.querySelectorAll("[data-skill-branch]").forEach(function (button) {
        button.addEventListener("click", function () { setSkillTreeBranch(button.dataset.skillBranch); });
    });
    document.querySelectorAll("[data-skill-view]").forEach(function (button) {
        button.addEventListener("click", function () { setSkillTreeView(button.dataset.skillView, true); });
    });
    document.getElementById("skill-tree-zoom-out").addEventListener("click", function () { setSkillTreeZoom(skillTreeZoom - 0.15, true); });
    document.getElementById("skill-tree-zoom-in").addEventListener("click", function () { setSkillTreeZoom(skillTreeZoom + 0.15, true); });
    document.getElementById("skill-tree-fit").addEventListener("click", fitSkillTree);
    document.getElementById("skill-tree-center").addEventListener("click", centerSkillTreeOnActiveNode);
    viewport.addEventListener("keydown", function (event) {
        if (!isSkillTreePanelOpen()) return;
        var directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        var direction = directions[event.key];
        if (direction) {
            event.preventDefault();
            if (event.target.dataset.skillId) {
                var origin = SKILL_GRAPH_LAYOUT[event.target.dataset.skillId];
                var candidates = getVisibleSkills().map(function (skill) {
                    var p = SKILL_GRAPH_LAYOUT[skill.id], dx = p.x - origin.x, dy = p.y - origin.y;
                    return { id: skill.id, primary: dx * direction[0] + dy * direction[1], secondary: Math.abs(dx * direction[1] + dy * direction[0]) };
                }).filter(function (item) { return item.primary > 0; }).sort(function (a, b) {
                    return (a.primary * a.primary + a.secondary * a.secondary * 2) -
                        (b.primary * b.primary + b.secondary * b.secondary * 2);
                });
                if (candidates.length) {
                    selectSkill(candidates[0].id);
                    focusSelectedSkill();
                    centerSkillTreeOnActiveNode();
                }
            } else scrollSkillTreeBy(direction[0] * 140, direction[1] * 140);
        } else if (event.key === "+" || event.key === "=" || event.key === "-") {
            event.preventDefault();
            setSkillTreeZoom(skillTreeZoom + (event.key === "-" ? -0.15 : 0.15), true);
        } else if (event.key === "Home") {
            event.preventDefault();
            fitSkillTree();
        }
    });
    var drag = null;
    viewport.addEventListener("pointerdown", function (event) {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        skillTreeDragging = false;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    });
    viewport.addEventListener("pointermove", function (event) {
        if (!drag || drag.id !== event.pointerId) return;
        var dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) {
            skillTreeDragging = true;
            viewport.setPointerCapture(event.pointerId);
            viewport.classList.add("dragging");
            viewport.scrollLeft = drag.left - dx;
            viewport.scrollTop = drag.top - dy;
        }
    });
    function stopDrag(event) {
        if (!drag || event.pointerId !== drag.id) return;
        if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
        drag = null;
        viewport.classList.remove("dragging");
        // The click following pointerup must not select a node after panning.
        window.setTimeout(function () { skillTreeDragging = false; }, 0);
    }
    viewport.addEventListener("pointerup", stopDrag);
    viewport.addEventListener("pointercancel", stopDrag);
    viewport.addEventListener("lostpointercapture", stopDrag);
    viewport.addEventListener("dragstart", function (event) { event.preventDefault(); });
    window.addEventListener("resize", function () {
        if (!skillTreeManualView) setSkillTreeView(window.matchMedia("(max-width: 600px)").matches ? "list" : "graph", false);
    });
    setSkillTreeView(skillTreeView, false);
}

function updateSkillTreeUI() {
    normalizeProgression();
    var toggle = document.getElementById("skill-tree-toggle");
    var panel = document.getElementById("skill-tree-panel");
    var unlocked = progression.totalRolls >= SKILL_TREE_UNLOCK_ROLLS;
    toggle.hidden = !unlocked;
    toggle.style.removeProperty("display");
    if (!unlocked && panel.open) panel.close();
    document.getElementById("skill-tree-total-rolls").textContent = progression.totalRolls + " lifetime rolls";
    document.getElementById("skill-tree-skill-points").textContent = progression.skillPoints + " skill point" + (progression.skillPoints === 1 ? "" : "s") + " available";
    document.getElementById("skill-tree-lifetime-score").textContent = progression.lifetimeScoreForSkillPoints + " lifetime score";
    document.getElementById("skill-tree-owned-skills").textContent = progression.ownedSkills.length + " skills owned · " + progression.spentSkillPoints + " points spent";
    renderSkills();
    updateSkillStatusMessage();
}


function updateSkillStatusMessage(lastEffectMessage) {
    var activeSkillElement = document.getElementById("active-skill");
    var activationMessageElement = document.getElementById("skill-activation-message");
    var activeSkills = progression.ownedSkills.map(function (skillId) {
        var skill = getSkillById(skillId);
        return skill ? skill.name : "";
    }).filter(Boolean);

    activeSkillElement.innerHTML = "Active Skills: " + (activeSkills.length ? activeSkills.join(", ") : "None");
    if (typeof lastEffectMessage === "string") {
        activationMessageElement.innerHTML = "Last Skill Effect: " + lastEffectMessage;
    }
}

function showFloatingText(message, anchorElement, type) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!message || !anchorElement) {
        return;
    }

    var anchorRect = anchorElement.getBoundingClientRect();
    var particle = document.createElement("span");
    var randomAngle = (-130 + (Math.random() * 80)) * (Math.PI / 180);
    var randomDistance = 70 + Math.random() * 130;
    var randomDuration = 750 + Math.random() * 650;
    var randomScale = 0.92 + Math.random() * 0.22;
    var xTravel = Math.cos(randomAngle) * randomDistance;
    var yTravel = Math.sin(randomAngle) * randomDistance;

    particle.className = "floating-text floating-text-" + (type || "skill");
    particle.textContent = message;
    particle.style.left = (anchorRect.left + (anchorRect.width / 2) + ((Math.random() * 24) - 12)) + "px";
    particle.style.top = (anchorRect.top + (anchorRect.height * 0.35) + ((Math.random() * 18) - 9)) + "px";
    particle.style.setProperty("--float-x", xTravel.toFixed(2) + "px");
    particle.style.setProperty("--float-y", yTravel.toFixed(2) + "px");
    particle.style.setProperty("--float-duration", randomDuration.toFixed(0) + "ms");
    particle.style.setProperty("--float-scale", randomScale.toFixed(2));
    document.body.appendChild(particle);

    particle.addEventListener("animationend", function () {
        if (particle.parentNode) {
            particle.parentNode.removeChild(particle);
        }
    });
}

function shouldActivateSkill(chance, eligibleForForcedTrigger) {
    if (eligibleForForcedTrigger && debugState.forcedSkillTrigger) {
        debugState.forcedSkillTrigger = false;
        return true;
    }

    return Math.random() < chance;
}

function getRandomRollForDie(dieSize) {
    return Math.floor(Math.random() * dieSize) + 1;
}

function getBaseRoll(dieSize) {
    if (debugState.forcedNextRoll !== null) {
        var forced = Math.max(1, Math.min(dieSize, Number(debugState.forcedNextRoll)));
        debugState.forcedNextRoll = null;
        return forced;
    }

    return getRandomRollForDie(dieSize);
}

function getRerollForFailedCheck(requiredRoll) {
    var firstReroll = getRandomRollForDie(requiredRoll);
    if (isSkillOwned("doubleRoll") && shouldActivateSkill(0.15, false)) {
        var secondReroll = getRandomRollForDie(requiredRoll);
        showFloatingText("Double Roll!", document.getElementById("roll-button"), "skill");
        return Math.max(firstReroll, secondReroll);
    }

    return firstReroll;
}

function resetCurrentRunState(keepMode) {
    lastRolledDie = null;
    currentDie = 0;
    wins = 0;
    losses = 0;
    score = 0;
    rolls = 0;
    session = 0;
    high = 0;

    if (!keepMode) {
        mode = "easy";
    }
}

function syncDevInputs() {
    var totalRollInput = document.getElementById("dev-total-rolls-input");
    var skillPointInput = document.getElementById("dev-set-skill-points-input");

    if (totalRollInput) {
        totalRollInput.value = progression.totalRolls;
    }

    if (skillPointInput) {
        skillPointInput.value = progression.skillPoints;
    }
}

function resetPlayerProgress(skipConfirm) {
    if (!skipConfirm) {
        var confirmed = window.confirm("Are you sure you want to reset all local progress and upgrades for this player?");
        if (!confirmed) {
            return;
        }
    }

    progression = getDefaultProgression();
    localStorage.removeItem("diceGameProgression");
    saveProgression();

    resetCurrentRunState(false);

    debugState.forcedNextRoll = null;
    debugState.forcedSkillTrigger = false;

    updateGameDisplay();
    setStatusMessage("Progress reset. Choose a mode and roll to begin.", "info");
    updateSkillStatusMessage("No skill effect this roll.");
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Local player progress and run state reset.");
}

function rollDice() {
    if (isRollCoolingDown) {
        return;
    }

    triggerRollCooldown();

    var requiredRoll = dice[currentDie];
    var initialRoll = getBaseRoll(requiredRoll);
    var finalRoll = initialRoll;
    var dieFaceRoll = initialRoll;
    var dieWasRerolled = false;
    var skillActivationMessages = [];
    normalizeProgression();
    var hasLuckyEdge = isSkillOwned("luckyEdge");
    var hasSecondChance = isSkillOwned("secondChance");
    var hasMomentum = isSkillOwned("momentum");

    if (hasLuckyEdge) {
        var luckyEdgeBonus = 1;
        var luckyEdgeChance = 0.15;

        if (isSkillOwned("heavyEdge")) {
            luckyEdgeBonus = isSkillOwned("brutalEdge") ? 3 : 2;
            luckyEdgeChance = isSkillOwned("reliableEdge") ? 0.20 : 0.15;
        } else if (isSkillOwned("sharperEdge")) {
            luckyEdgeChance = isSkillOwned("keenEdge") ? 0.30 : 0.20;
        }

        if (shouldActivateSkill(luckyEdgeChance, true)) {
            finalRoll += luckyEdgeBonus;
            skillActivationMessages.push("Lucky Edge +" + luckyEdgeBonus);
            showFloatingText("Lucky Edge +" + luckyEdgeBonus, document.getElementById("roll-button"), "skill");
        }
    }

    var failedRoll = finalRoll < requiredRoll;
    if (hasSecondChance && failedRoll) {
        var secondChanceChance = isSkillOwned("steadierChance") ? 0.25 : (isSkillOwned("saferChance") ? 0.15 : 0.10);

        if (shouldActivateSkill(secondChanceChance, true)) {
            skillActivationMessages.push("Second Chance!");
            showFloatingText("Second Chance!", document.getElementById("roll-button"), "skill");
            finalRoll = getRerollForFailedCheck(requiredRoll);
            dieFaceRoll = finalRoll;
            dieWasRerolled = true;
            failedRoll = finalRoll < requiredRoll;

            if (failedRoll && isSkillOwned("echoChance") && shouldActivateSkill(0.01, true)) {
                skillActivationMessages.push("Echo Chance!");
                showFloatingText("Echo Chance!", document.getElementById("roll-button"), "skill");
                finalRoll = getRerollForFailedCheck(requiredRoll);
                dieFaceRoll = finalRoll;
                failedRoll = finalRoll < requiredRoll;

                if (failedRoll && isSkillOwned("tripleEcho") && shouldActivateSkill(0.05, false)) {
                    skillActivationMessages.push("Triple Echo!");
                    showFloatingText("Triple Echo!", document.getElementById("roll-button"), "skill");
                    finalRoll = getRandomRollForDie(requiredRoll);
                    dieFaceRoll = finalRoll;
                    failedRoll = finalRoll < requiredRoll;
                }
            }
        }
    }

    if (hasMomentum && isSkillOwned("burstMomentum") && shouldActivateSkill(0.05, true)) {
        finalRoll += 3;
        skillActivationMessages.push("Burst Momentum +3");
        showFloatingText("Burst Momentum +3", document.getElementById("roll-button"), "skill");
    }

    lastRolledDie = { sides: requiredRoll, face: dieFaceRoll, total: finalRoll, rerolled: dieWasRerolled };
    rolls += 1;
    session += 1;
    progression.totalRolls += 1;
    normalizeProgression();
    saveProgression();

    var pointsAdded = finalRoll;
    if (mode == "normal") {
        pointsAdded *= Math.trunc(Math.ceil(session / 100)) * (Math.abs(losses - (losses * (wins + 1))) + 1);
    }

    var scoreBeforeRoll = score;
    if (dice[currentDie] == 4 & mode == "normal") {
        score += pointsAdded;
    } else if (dice[currentDie] == 6 & mode == "normal") {
        score += pointsAdded * 2;
    } else if (dice[currentDie] == 8 & mode == "normal") {
        score += pointsAdded * 4;
    } else if (dice[currentDie] == 10 & mode == "normal") {
        score += pointsAdded * 8;
    } else if (dice[currentDie] == 12 & mode == "normal") {
        score += pointsAdded * 16;
    } else if (dice[currentDie] == 20 & mode == "normal") {
        score += pointsAdded * 128;
    } else {
        score += finalRoll;
    }

    if (hasMomentum) {
        var baseScoreGained = score - scoreBeforeRoll;
        if (baseScoreGained > 0) {
            var momentumRate = isSkillOwned("greaterMomentum") ? 0.15 : 0.10;
            if (isSkillOwned("overflowMomentum")) {
                momentumRate = 0.20;
            }
            var momentumBonus = Math.round(baseScoreGained * momentumRate);
            if (momentumBonus > 0) {
                score += momentumBonus;
                skillActivationMessages.push("Momentum +" + Math.round(momentumRate * 100) + "% Score");
                showFloatingText("Momentum +" + Math.round(momentumRate * 100) + "% Score", document.getElementById("roll-button"), "skill");
            }

            if (isSkillOwned("criticalMomentum") && shouldActivateSkill(0.01, true)) {
                var criticalMomentumBonus = Math.round((score - scoreBeforeRoll) * (isSkillOwned("deadlyMomentum") ? 1.2 : 1));
                if (criticalMomentumBonus > 0) {
                    score += criticalMomentumBonus;
                    skillActivationMessages.push("Critical Momentum x" + (isSkillOwned("deadlyMomentum") ? "2.2" : "2") + "!");
                    showFloatingText("Critical Momentum x" + (isSkillOwned("deadlyMomentum") ? "2.2" : "2") + "!", document.getElementById("roll-button"), "skill");
                }
            }
        }
    }

    var scoreGained = score - scoreBeforeRoll;
    if (scoreGained > 0) {
        showFloatingText("+" + scoreGained, document.getElementById("score") || document.getElementById("roll-button"), "score");
    }

    var skillPointsEarnedFromRoll = awardSkillPointsFromScoreGain(scoreGained);
    var nextThreshold = getSkillPointRateForMode(mode) - (progression.lifetimeScoreForSkillPoints % getSkillPointRateForMode(mode));
    if (nextThreshold === getSkillPointRateForMode(mode)) {
        nextThreshold = 0;
    }

    if (finalRoll >= requiredRoll) {
        currentDie += 1;

        if (currentDie > high) {
            high = currentDie;
        }

        if (currentDie >= dice.length) {
            completeRun();
            updateSkillStatusMessage(skillActivationMessages.length ? skillActivationMessages.join(", ") : "No skill effect this roll.");
            setDevStatus("Run complete. Final roll: " + finalRoll + ".");
            return;
        }

        updateGameDisplay("You rolled a " + finalRoll + " (required: " + requiredRoll + ")");
        if (skillPointsEarnedFromRoll > 0) {
            setStatusMessage("Great roll! You earned " + skillPointsEarnedFromRoll + " skill point" + (skillPointsEarnedFromRoll === 1 ? "" : "s") + " from score.", "success");
            setRunCompleteMessage("Skill point gained from score! Keep rolling to earn more.");
        } else {
            setStatusMessage("Great roll! Keep climbing. " + nextThreshold + " more score for next skill point.", "success");
        }
    } else {
        if (mode == "normal") {
            currentDie = 0;
            losses += 1;
            updateGameDisplay("You rolled a " + finalRoll + " (required: " + requiredRoll + ")");
            if (skillPointsEarnedFromRoll > 0) {
                setStatusMessage("You rolled a " + finalRoll + ". Back to start, but you earned " + skillPointsEarnedFromRoll + " skill point" + (skillPointsEarnedFromRoll === 1 ? "" : "s") + " from score.", "warning");
                setRunCompleteMessage("You earned a skill point from score even though the run failed.");
            } else {
                setStatusMessage("You rolled a " + finalRoll + ". Not high enough. Back to the beginning.", "warning");
            }
        } else {
            updateGameDisplay("You rolled a " + finalRoll + " (required: " + requiredRoll + ")");
            if (skillPointsEarnedFromRoll > 0) {
                setStatusMessage("You rolled a " + finalRoll + ". Not high enough, but you earned " + skillPointsEarnedFromRoll + " skill point" + (skillPointsEarnedFromRoll === 1 ? "" : "s") + " from score.", "warning");
                setRunCompleteMessage("Skill point gained from score! Failed rolls do not remove earned progression.");
            } else {
                setStatusMessage("You rolled a " + finalRoll + ". Not high enough. Roll again.", "warning");
            }
        }
    }

    updateSkillTreeUI();
    updateSkillStatusMessage(skillActivationMessages.length ? skillActivationMessages.join(", ") : "No skill effect this roll.");
    setDevStatus("Roll complete. Final roll: " + finalRoll + ".");
}

function setEasyMode() {
    lastRolledDie = null;
    mode = "easy";
    setRunCompleteMessage("Easy mode: safer, slower progression (1 skill point per 250 score earned). Skill points are awarded during the run.");
    currentDie = 0;
    score = 0;
    rolls = 0;
    session = 0;
    wins = 0;
    high = 0;
    updateGameDisplay();
    setStatusMessage("Easy mode enabled. Failed rolls let you try the same die again.", "info");
    updateSkillStatusMessage("No skill effect this roll.");
    return;
}

function setNormalMode() {
    lastRolledDie = null;
    mode = "normal";
    setRunCompleteMessage("Normal mode: riskier, faster progression (1 skill point per 100 score earned). Skill points are awarded during the run.");
    currentDie = 0;
    score = 0;
    rolls = 0;
    session = 0;
    wins = 0;
    losses = 0;
    high = 0;
    updateGameDisplay();
    setStatusMessage("Normal mode enabled. Failed rolls send you back to the first die.", "info");
    updateSkillStatusMessage("No skill effect this roll.");
    return;
}

function openDeveloperMenu() {
    debugState.enabled = true;
    document.getElementById("developer-menu").style.display = "block";
    syncDevInputs();
    setDevStatus("Developer menu opened.");
}

function closeDeveloperMenu() {
    document.getElementById("developer-menu").style.display = "none";
    debugState.enabled = false;
}

function setDevStatus(message) {
    var status = document.getElementById("dev-status-message");
    if (status) {
        status.innerHTML = message;
    }
}

function devSetTotalRolls() {
    var value = Number(document.getElementById("dev-total-rolls-input").value);
    progression.totalRolls = Math.max(0, value || 0);
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Set total rolls to " + progression.totalRolls + ".");
}

function devAddRolls(amount) {
    progression.totalRolls += amount;
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Added " + amount + " rolls.");
}


function devAddSkillPoints() {
    var value = Number(document.getElementById("dev-add-skill-points-input").value);
    var pointsToAdd = Math.max(0, value || 0);
    if (pointsToAdd <= 0) {
        setDevStatus("Add skill points value must be at least 1.");
        return;
    }

    progression.skillPoints += pointsToAdd;
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Added " + pointsToAdd + " skill point(s).");
}

function devSetSkillPoints() {
    var targetPoints = Number(document.getElementById("dev-set-skill-points-input").value);
    targetPoints = Math.max(0, targetPoints || 0);

    progression.skillPoints = targetPoints;
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Set available skill points to " + progression.skillPoints + ".");
}

function devResetProgression() {
    resetPlayerProgress(true);
    setDevStatus("Progression reset.");
}

function devUnlockAllSkills() {
    progression.ownedSkills = SKILLS.map(function (skill) {
        return skill.id;
    });
    progression.spentSkillPoints = progression.ownedSkills.reduce(function (total, skillId) {
        var skill = getSkillById(skillId);
        return total + (skill ? skill.cost : 0);
    }, 0);
    progression.skillPoints = Math.max(progression.skillPoints, 0);
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("All skills purchased/unlocked.");
}

function devClearUnlockedSkills() {
    progression.spentSkillPoints = 0;
    progression.ownedSkills = [];
    normalizeProgression();
    saveProgression();
    updateSkillTreeUI();
    syncDevInputs();
    setDevStatus("Owned skills cleared.");
}

function devSetForcedRoll() {
    var value = Number(document.getElementById("dev-force-roll-input").value);
    if (!value || value < 1) {
        setDevStatus("Forced roll must be at least 1.");
        return;
    }

    debugState.forcedNextRoll = value;
    setDevStatus("Next roll forced to " + value + " (clamped to current die size).");
}

function devForceNextSkillTrigger() {
    debugState.forcedSkillTrigger = true;
    setDevStatus("Next eligible skill trigger forced.");
}

function devClearForcedRoll() {
    debugState.forcedNextRoll = null;
    setDevStatus("Forced roll cleared.");
}

function devClearForcedTrigger() {
    debugState.forcedSkillTrigger = false;
    setDevStatus("Forced skill trigger cleared.");
}

function devSetScore() {
    var value = Number(document.getElementById("dev-score-input").value);
    score = value || 0;
    updateGameDisplay();
    setDevStatus("Score set to " + score + ".");
}

function devResetRunStats() {
    resetCurrentRunState(true);
    updateGameDisplay();
    setStatusMessage("Run stats reset.", "info");
    setDevStatus("Current run stats reset.");
}

window.onload = function () {
    normalizeProgression();
    saveProgression();
    updateGameDisplay();
    setStatusMessage("Choose a mode and roll to begin.", "info");
    setRunCompleteMessage("Easy mode: safer, slower progression (1 skill point per 250 score earned). Skill points are awarded during the run.");
    updateSkillTreeUI();
    updateSkillStatusMessage("No skill effect this roll.");
    setupSkillTreeKeyboardNavigation();
};
