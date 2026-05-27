/**
 * Minder Graph Visualization — Obsidian-style
 * Full-featured force-directed graph with clustering
 */

function GraphVisualization(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.nodes = [];
    this.edges = [];
    this.clusters = [];
    this.hoveredNode = null;
    this.selectedNode = null;
    this.tooltip = document.getElementById('graph-tooltip');
    this.animationId = null;
    this.isDragging = false;
    this.dragNode = null;
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.scale = 1;
    this.minScale = 0.1;
    this.maxScale = 4;

    this.resize();
    var self = this;
    window.addEventListener('resize', function() { self.resize(); });

    this.canvas.addEventListener('mousemove', function(e) { self.handleMouseMove(e); });
    this.canvas.addEventListener('mousedown', function(e) { self.handleMouseDown(e); });
    this.canvas.addEventListener('mouseup', function(e) { self.handleMouseUp(e); });
    this.canvas.addEventListener('mouseleave', function() {
        self.hoveredNode = null;
        self.isDragging = false;
        self.dragNode = null;
        self.isPanning = false;
        self.hideTooltip();
    });
    this.canvas.addEventListener('wheel', function(e) { self.handleWheel(e); }, { passive: false });

    this.loadData();
}

GraphVisualization.prototype.resize = function() {
    var container = this.canvas.parentElement;
    var dpr = window.devicePixelRatio || 1;
    this.canvas.width = container.clientWidth * dpr;
    this.canvas.height = container.clientHeight * dpr;
    this.canvas.style.width = container.clientWidth + 'px';
    this.canvas.style.height = container.clientHeight + 'px';
    this.ctx.scale(dpr, dpr);
    this.width = container.clientWidth;
    this.height = container.clientHeight;
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;
};

GraphVisualization.prototype.loadData = function() {
    var self = this;
    API.getGraphData().then(function(data) {
        var nodesData = data.nodes || [];
        var edgesData = data.edges || [];

        // Initialize node positions in a circle
        var angleStep = (Math.PI * 2) / Math.max(nodesData.length, 1);
        self.nodes = nodesData.map(function(n, i) {
            var angle = i * angleStep;
            var radius = 120 + Math.random() * 80;
            return {
                id: n.id,
                title: n.title,
                slug: n.slug,
                x: self.centerX + Math.cos(angle) * radius,
                y: self.centerY + Math.sin(angle) * radius,
                vx: 0,
                vy: 0,
                radius: n.title.length > 20 ? 8 : 6,
                mass: 1,
                fixed: false,
                cluster: null,
            };
        });

        self.edges = edgesData.map(function(e) {
            return {
                source: e.source,
                target: e.target,
            };
        });

        // Build adjacency list and detect clusters
        self.buildAdjacency();
        self.detectClusters();
        self.assignClusterColors();

        self.startAnimation();
    }).catch(function(error) {
        console.error('Failed to load graph data:', error);
    });
};

GraphVisualization.prototype.buildAdjacency = function() {
    this.adjacency = {};
    for (var i = 0; i < this.nodes.length; i++) {
        this.adjacency[this.nodes[i].id] = [];
    }
    for (var j = 0; j < this.edges.length; j++) {
        var e = this.edges[j];
        if (this.adjacency[e.source]) this.adjacency[e.source].push(e.target);
        if (this.adjacency[e.target]) this.adjacency[e.target].push(e.source);
    }
};

GraphVisualization.prototype.detectClusters = function() {
    // Louvain-like community detection
    var clusters = [];
    var visited = {};

    for (var i = 0; i < this.nodes.length; i++) {
        var node = this.nodes[i];
        if (visited[node.id]) continue;

        // BFS to find connected component
        var cluster = [];
        var queue = [node.id];
        visited[node.id] = true;

        while (queue.length > 0) {
            var currId = queue.shift();
            cluster.push(currId);
            var neighbors = this.adjacency[currId] || [];
            for (var j = 0; j < neighbors.length; j++) {
                var nid = neighbors[j];
                if (!visited[nid]) {
                    visited[nid] = true;
                    queue.push(nid);
                }
            }
        }

        // Only create cluster if >= 10 nodes
        if (cluster.length >= 10) {
            clusters.push(cluster);
            // Mark nodes with cluster index
            for (var k = 0; k < cluster.length; k++) {
                var n = this.findNode(cluster[k]);
                if (n) n.cluster = clusters.length - 1;
            }
        }
    }

    this.clusters = clusters;
};

GraphVisualization.prototype.assignClusterColors = function() {
    var colors = [
        '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981',
        '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
        '#f97316', '#84cc16', '#a855f7', '#3b82f6'
    ];
    this.clusterColors = colors;
};

GraphVisualization.prototype.findNode = function(id) {
    for (var i = 0; i < this.nodes.length; i++) {
        if (this.nodes[i].id === id) return this.nodes[i];
    }
    return null;
};

GraphVisualization.prototype.getClusterBounds = function(clusterIndex) {
    var clusterNodes = this.nodes.filter(function(n) { return n.cluster === clusterIndex; });
    if (clusterNodes.length === 0) return null;

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < clusterNodes.length; i++) {
        var n = clusterNodes[i];
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
    }

    var padding = 40;
    return {
        x: minX - padding,
        y: minY - padding,
        width: (maxX - minX) + padding * 2,
        height: (maxY - minY) + padding * 2,
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
    };
};

GraphVisualization.prototype.startAnimation = function() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animate();
};

GraphVisualization.prototype.animate = function() {
    this.updatePhysics();
    this.render();
    var self = this;
    this.animationId = requestAnimationFrame(function() { self.animate(); });
};

GraphVisualization.prototype.updatePhysics = function() {
    var repulsion = 3000;
    var springLength = 100;
    var springStrength = 0.03;
    var damping = 0.92;
    var centerForce = 0.015;

    // Repulsion between all nodes
    for (var i = 0; i < this.nodes.length; i++) {
        for (var j = i + 1; j < this.nodes.length; j++) {
            var dx = this.nodes[j].x - this.nodes[i].x;
            var dy = this.nodes[j].y - this.nodes[i].y;
            var dist = Math.sqrt(dx * dx + dy * dy) || 1;
            var force = repulsion / (dist * dist);

            // Same cluster = less repulsion
            if (this.nodes[i].cluster !== null && this.nodes[i].cluster === this.nodes[j].cluster) {
                force *= 0.3;
            }

            var fx = (dx / dist) * force;
            var fy = (dy / dist) * force;

            this.nodes[i].vx -= fx;
            this.nodes[i].vy -= fy;
            this.nodes[j].vx += fx;
            this.nodes[j].vy += fy;
        }
    }

    // Spring force along edges
    for (var k = 0; k < this.edges.length; k++) {
        var edge = this.edges[k];
        var source = this.findNode(edge.source);
        var target = this.findNode(edge.target);
        if (!source || !target) continue;

        var sdx = target.x - source.x;
        var sdy = target.y - source.y;
        var sdist = Math.sqrt(sdx * sdx + sdy * sdy) || 1;
        var sforce = (sdist - springLength) * springStrength;

        var sfx = (sdx / sdist) * sforce;
        var sfy = (sdy / sdist) * sforce;

        source.vx += sfx;
        source.vy += sfy;
        target.vx -= sfx;
        target.vy -= sfy;
    }

    // Cluster cohesion — pull nodes toward cluster center
    for (var c = 0; c < this.clusters.length; c++) {
        var bounds = this.getClusterBounds(c);
        if (!bounds) continue;
        var clusterForce = 0.008;
        for (var ci = 0; ci < this.nodes.length; ci++) {
            if (this.nodes[ci].cluster === c) {
                this.nodes[ci].vx += (bounds.cx - this.nodes[ci].x) * clusterForce;
                this.nodes[ci].vy += (bounds.cy - this.nodes[ci].y) * clusterForce;
            }
        }
    }

    // Center force toward viewport center
    for (var m = 0; m < this.nodes.length; m++) {
        if (!this.nodes[m].fixed) {
            this.nodes[m].vx += (this.centerX - this.nodes[m].x) * centerForce;
            this.nodes[m].vy += (this.centerY - this.nodes[m].y) * centerForce;
        }
    }

    // Apply velocity and damping
    for (var p = 0; p < this.nodes.length; p++) {
        if (!this.nodes[p].fixed || this.nodes[p] !== this.dragNode) {
            this.nodes[p].vx *= damping;
            this.nodes[p].vy *= damping;
            this.nodes[p].x += this.nodes[p].vx;
            this.nodes[p].y += this.nodes[p].vy;
        }

        // Keep within bounds with margin
        var margin = 50;
        this.nodes[p].x = Math.max(margin, Math.min(this.width - margin, this.nodes[p].x));
        this.nodes[p].y = Math.max(margin, Math.min(this.height - margin, this.nodes[p].y));
    }
};

GraphVisualization.prototype.toScreen = function(x, y) {
    return {
        x: (x + this.panX) * this.scale,
        y: (y + this.panY) * this.scale
    };
};

GraphVisualization.prototype.toWorld = function(x, y) {
    return {
        x: x / this.scale - this.panX,
        y: y / this.scale - this.panY
    };
};

GraphVisualization.prototype.render = function() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.save();

    // Draw cluster backgrounds first
    for (var c = 0; c < this.clusters.length; c++) {
        var bounds = this.getClusterBounds(c);
        if (!bounds) continue;
        var tl = this.toScreen(bounds.x, bounds.y);
        var br = this.toScreen(bounds.x + bounds.width, bounds.y + bounds.height);

        this.ctx.fillStyle = 'rgba(139, 92, 246, 0.04)';
        this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.12)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.roundRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y, 20);
        this.ctx.fill();
        this.ctx.stroke();

        // Cluster label
        var center = this.toScreen(bounds.cx, bounds.y - 5);
        this.ctx.fillStyle = this.clusterColors[c % this.clusterColors.length];
        this.ctx.font = 'bold 11px Inter, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Cluster ' + (c + 1) + ' (' + this.clusters[c].length + ')', center.x, center.y);
    }

    // Draw edges
    for (var e = 0; e < this.edges.length; e++) {
        var edge = this.edges[e];
        var eSource = this.findNode(edge.source);
        var eTarget = this.findNode(edge.target);
        if (!eSource || !eTarget) continue;

        var s = this.toScreen(eSource.x, eSource.y);
        var t = this.toScreen(eTarget.x, eTarget.y);

        // Edge opacity based on zoom
        var baseAlpha = Math.min(0.3, 0.15 / Math.max(this.scale, 0.5));

        // Highlight edges connected to hovered node
        var isConnected = this.hoveredNode &&
            (eSource === this.hoveredNode || eTarget === this.hoveredNode);

        if (isConnected) {
            this.ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
            this.ctx.lineWidth = 2 * this.scale;
        } else if (this.hoveredNode) {
            this.ctx.strokeStyle = 'rgba(200, 200, 210, 0.1)';
            this.ctx.lineWidth = 0.5;
        } else {
            this.ctx.strokeStyle = 'rgba(180, 180, 200, ' + baseAlpha + ')';
            this.ctx.lineWidth = Math.max(0.5, 1 * this.scale);
        }

        this.ctx.beginPath();
        this.ctx.moveTo(s.x, s.y);
        this.ctx.lineTo(t.x, t.y);
        this.ctx.stroke();
    }

    // Draw nodes
    for (var i = 0; i < this.nodes.length; i++) {
        var node = this.nodes[i];
        var pos = this.toScreen(node.x, node.y);
        var isHovered = this.hoveredNode === node;
        var isSelected = this.selectedNode === node;
        var isDimmed = this.hoveredNode && !isHovered && !this.isNeighbor(node, this.hoveredNode);

        var nodeRadius = (isHovered ? node.radius * 1.8 : node.radius) * Math.max(0.6, Math.min(this.scale, 1.5));

        if (isDimmed) {
            this.ctx.globalAlpha = 0.2;
        }

        // Glow for hovered/selected
        if (isHovered || isSelected) {
            var glowColor = node.cluster !== null
                ? this.clusterColors[node.cluster % this.clusterColors.length]
                : '#8b5cf6';
            var gradient = this.ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, nodeRadius * 4);
            gradient.addColorStop(0, glowColor + '40');
            gradient.addColorStop(1, glowColor + '00');
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, nodeRadius * 4, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Node fill color
        var fillColor;
        if (node.cluster !== null) {
            fillColor = this.clusterColors[node.cluster % this.clusterColors.length];
        } else {
            fillColor = isHovered ? '#a78bfa' : '#8b5cf6';
        }

        this.ctx.fillStyle = fillColor;
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
        this.ctx.fill();

        // Node border
        this.ctx.strokeStyle = isHovered ? '#ffffff' : (node.cluster !== null ? '#ffffff' : '#7c3aed');
        this.ctx.lineWidth = isHovered ? 2.5 : 1.5;
        this.ctx.stroke();

        // Label
        if (this.scale > 0.4 || isHovered) {
            var labelAlpha = isHovered ? 1 : Math.min(1, (this.scale - 0.3) * 1.5);
            if (!isDimmed) {
                this.ctx.globalAlpha = labelAlpha;
                this.ctx.fillStyle = isHovered ? '#1a1a2e' : '#4a4a5a';
                this.ctx.font = (isHovered ? '600' : '500') + ' ' + Math.max(10, Math.min(12, 11 * this.scale)) + 'px Inter, sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(node.title.length > 25 ? node.title.substring(0, 22) + '...' : node.title, pos.x, pos.y + nodeRadius + 14);
                this.ctx.globalAlpha = isDimmed ? 0.2 : 1;
            }
        }

        this.ctx.globalAlpha = 1;
    }

    this.ctx.restore();
};

GraphVisualization.prototype.isNeighbor = function(nodeA, nodeB) {
    if (!nodeA || !nodeB) return false;
    var neighbors = this.adjacency[nodeA.id] || [];
    return neighbors.indexOf(nodeB.id) !== -1;
};

GraphVisualization.prototype.getNodeAt = function(x, y) {
    var world = this.toWorld(x, y);
    // Check in reverse order (top nodes first)
    for (var i = this.nodes.length - 1; i >= 0; i--) {
        var dx = world.x - this.nodes[i].x;
        var dy = world.y - this.nodes[i].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20 / this.scale) {
            return this.nodes[i];
        }
    }
    return null;
};

GraphVisualization.prototype.handleMouseMove = function(e) {
    var rect = this.canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;

    if (this.isPanning) {
        this.panX += (x - this.lastPanX) / this.scale;
        this.panY += (y - this.lastPanY) / this.scale;
        this.lastPanX = x;
        this.lastPanY = y;
        return;
    }

    if (this.isDragging && this.dragNode) {
        var world = this.toWorld(x, y);
        this.dragNode.x = world.x;
        this.dragNode.y = world.y;
        this.dragNode.vx = 0;
        this.dragNode.vy = 0;
        return;
    }

    var found = this.getNodeAt(x, y);

    this.hoveredNode = found;
    this.canvas.style.cursor = found ? 'pointer' : (this.isPanning ? 'grabbing' : 'default');

    if (found && this.tooltip) {
        this.tooltip.textContent = found.title;
        this.tooltip.style.left = (x + 12) + 'px';
        this.tooltip.style.top = (y - 36) + 'px';
        this.tooltip.style.opacity = '1';
    } else {
        this.hideTooltip();
    }
};

GraphVisualization.prototype.handleMouseDown = function(e) {
    if (e.button !== 0) return; // Left click only
    var rect = this.canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;

    var node = this.getNodeAt(x, y);
    if (node) {
        this.isDragging = true;
        this.dragNode = node;
        node.fixed = true;
        this.selectedNode = node;
    } else {
        this.isPanning = true;
        this.lastPanX = x;
        this.lastPanY = y;
        this.canvas.style.cursor = 'grabbing';
    }
};

GraphVisualization.prototype.handleMouseUp = function(e) {
    if (this.isDragging && this.dragNode) {
        this.dragNode.fixed = false;
        this.dragNode = null;
        this.isDragging = false;
    }
    this.isPanning = false;
    this.canvas.style.cursor = this.hoveredNode ? 'pointer' : 'default';

    // Click on node (not drag)
    if (!this.isDragging && this.hoveredNode && e.button === 0) {
        // Small threshold to distinguish click from drag
    }
};

GraphVisualization.prototype.handleClick = function(e) {
    if (this.hoveredNode) {
        window.location.href = '/note/' + this.hoveredNode.slug + '/';
    }
};

GraphVisualization.prototype.handleWheel = function(e) {
    e.preventDefault();
    var rect = this.canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;

    var worldBefore = this.toWorld(x, y);

    var delta = e.deltaY > 0 ? 0.9 : 1.1;
    var newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * delta));

    this.scale = newScale;

    // Zoom toward mouse position
    var worldAfter = this.toWorld(x, y);
    this.panX += worldAfter.x - worldBefore.x;
    this.panY += worldAfter.y - worldBefore.y;
};

GraphVisualization.prototype.hideTooltip = function() {
    if (this.tooltip) {
        this.tooltip.style.opacity = '0';
    }
};

GraphVisualization.prototype.zoomToFit = function() {
    if (this.nodes.length === 0) return;

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < this.nodes.length; i++) {
        var n = this.nodes[i];
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
    }

    var padding = 80;
    var contentWidth = (maxX - minX) + padding * 2;
    var contentHeight = (maxY - minY) + padding * 2;

    this.scale = Math.min(this.width / contentWidth, this.height / contentHeight, 1.5);
    this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
    this.panX = (this.width / 2 / this.scale) - (minX + maxX) / 2;
    this.panY = (this.height / 2 / this.scale) - (minY + maxY) / 2;
};

GraphVisualization.prototype.resetView = function() {
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    var canvas = document.getElementById('graph-canvas');
    if (canvas) {
        window.graphApp = new GraphVisualization('graph-canvas');
    }
});
