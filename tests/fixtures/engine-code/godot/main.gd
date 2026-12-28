extends Node2D
# Plays the shipped example character with real input events and prints what happened as one JSON line.
var hitstop: Hitstop
var player: CharacterBody2D
var dummies := []
var out := {}
var attacks := []
var tick := 0

func _ready() -> void:
	process_physics_priority = -10
	seed(1)
	await run()
	print("RESULT ", JSON.stringify(out))
	get_tree().quit()

func _physics_process(_d: float) -> void: tick += 1
func steps(n: int) -> void:
	for i in n: await get_tree().physics_frame
func press(action: String, down := true) -> void:
	var e := InputEventAction.new(); e.action = action; e.pressed = down; Input.parse_input_event(e); Input.flush_buffered_events()

func body(node: PhysicsBody2D, size: Vector2, at: Vector2) -> PhysicsBody2D:
	var c := CollisionShape2D.new(); var r := RectangleShape2D.new(); r.size = size; c.shape = r; node.add_child(c)
	node.position = at; add_child(node); return node
func stage(width := 2000.0, spots := []) -> void:
	for a in ["jump", "attack", "move_left", "move_right"]: press(a, false)
	for c in get_children(): c.queue_free()
	await steps(2)
	hitstop = Hitstop.new(); add_child(hitstop)
	body(StaticBody2D.new(), Vector2(width, 20), Vector2(0, 100))
	player = CharacterBody2D.new(); player.set_script(load("res://code/player_example.gd")); body(player, Vector2(20, 20), Vector2(0, 80))
	player.collision_layer = 2
	dummies = []; attacks = []
	for x in spots:
		var d := CharacterBody2D.new(); d.set_script(load("res://dummy.gd")); body(d, Vector2(20, 20), Vector2(x, 80)); d.collision_layer = 4; dummies.append(d)
	player.attacked.connect(func(_f):
		attacks.append(tick)
		if dummies.is_empty(): return
		for d in dummies: d.hp -= 1; d.knockback.start(d, player.global_position); hitstop.freeze([player, d], 0.08))
	await steps(20)
func rise(n: int) -> float:
	var top := player.position.y; var y0 := top
	for i in n: await steps(1); top = minf(top, player.position.y)
	return y0 - top

func run() -> void:
	await stage()
	press("attack"); await steps(14); press("attack", false); press("attack"); await steps(70)
	out.attacks = attacks.size(); out.attack_gap = attacks[-1] - attacks[0]

	await stage(2000.0, [30.0, 45.0])
	var x := [dummies[0].position.x, dummies[1].position.x]
	press("attack"); await steps(1)
	var frozen := 0
	for i in 12: await steps(1); frozen += int(hitstop.is_frozen(player))
	await steps(40)
	out.two_targets = {"frozen_ticks": frozen, "hp": [dummies[0].hp, dummies[1].hp], "pushed": [dummies[0].position.x - x[0], dummies[1].position.x - x[1]], "awake": [player, dummies[0], dummies[1]].all(func(b): return b.is_physics_processing())}
	press("move_right"); var px := player.position.x; await steps(20); out.two_targets.player_moves = player.position.x - px

	await stage(); press("jump"); out.full_jump = await rise(60)
	await stage(); press("jump"); await steps(3); press("jump", false); out.short_jump = await rise(60)
	await stage(2000.0, [30.0]); press("attack"); await steps(3); out.was_frozen = hitstop.is_frozen(player); press("jump"); out.jump_pressed_while_frozen = await rise(60)
	await stage(2000.0, [30.0]); press("jump"); press("attack"); await steps(3); out.was_frozen = out.was_frozen and hitstop.is_frozen(player)
	var vy := player.velocity.y; press("jump", false); await steps(1); out.speed_kept = vy < -300.0 and player.velocity.y == vy; out.jump_let_go_while_frozen = await rise(60)

	await stage(); get_tree().paused = true; await steps(3); press("jump"); await steps(3); get_tree().paused = false; out.jump_pressed_while_paused = await rise(60)

	await stage(); player.position.y = 40.0; player.velocity.y = 200.0; await steps(5); out.airborne_before_press = not player.is_on_floor(); press("jump"); out.buffered_jump = await rise(40); await steps(20); out.buffered_once = player.is_on_floor() and absf(player.velocity.y) < 1.0

	for late in [3, 15]:
		await stage(200.0); player.position.x = 90.0; press("move_right"); await steps(1)
		while player.is_on_floor(): await steps(1)
		await steps(late - 1); press("jump"); await steps(3); out["ledge_%d" % late] = player.velocity.y < 0.0

	await stage(); hitstop.freeze([player], 0.08); await steps(3); hitstop.freeze([player], 0.08); var n := 3
	while hitstop.is_frozen(player) and n < 60: await steps(1); n += 1
	out.overlap_ticks = n; out.overlap_awake = player.is_physics_processing()
	var gone := CharacterBody2D.new(); add_child(gone); hitstop.freeze([gone], 0.05); gone.free(); await steps(6)

	var cam := Camera2D.new(); cam.offset = Vector2(7, 3); add_child(cam); var shaker := ScreenShake.new(); cam.add_child(shaker)
	shaker.shake(6.0, 0.2); shaker.shake(2.0, 5.0); var reach := 0.0
	for i in 30: await get_tree().process_frame; reach = maxf(reach, absf(cam.offset.x - 7.0))
	out.shake = {"reach": reach, "back": cam.offset == Vector2(7, 3)}
	shaker.strength = 0.0; shaker.shake(6.0, 0.2); await get_tree().process_frame; await get_tree().process_frame; out.shake.off = cam.offset == Vector2(7, 3)
	await in_3d()

func in_3d() -> void:
	var cam := Camera3D.new(); cam.h_offset = 0.5; cam.v_offset = -0.25; cam.position = Vector3(0, 2, 8); add_child(cam); var shaker := ScreenShake3D.new(); cam.add_child(shaker)
	shaker.shake(0.15, 0.2); shaker.shake(0.05, 5.0); var reach := 0.0; var still := true
	for i in 6: await get_tree().process_frame
	shaker.shake(0.15, 0.2) # again before the first one ended
	for i in 30: await get_tree().process_frame; reach = maxf(reach, maxf(absf(cam.h_offset - 0.5), absf(cam.v_offset + 0.25))); still = still and cam.position == Vector3(0, 2, 8)
	out.shake_3d = {"reach": reach, "back": cam.h_offset == 0.5 and cam.v_offset == -0.25, "still": still}
	shaker.strength = 0.0; shaker.shake(0.15, 0.2); await get_tree().process_frame; await get_tree().process_frame; out.shake_3d.off = cam.h_offset == 0.5

	out.push_3d = []
	for from in [Vector3(-1, 0, 0), Vector3(0, 0, -1), Vector3(1, 3, 1), Vector3.ZERO]: # the third attacker stands higher, the last one in the same place
		var enemy := CharacterBody3D.new(); enemy.set_script(load("res://dummy_3d.gd")); add_child(enemy); enemy.knockback.start(enemy, from)
		var v := enemy.velocity; await steps(20); out.push_3d.append({"flat": Vector2(v.x, v.z).length(), "up": v.y, "x": enemy.position.x, "z": enemy.position.z}); enemy.queue_free()

	var hero := Node3D.new(); add_child(hero); var old := StandardMaterial3D.new(); var parts := []
	for i in 3: var mesh := MeshInstance3D.new(); mesh.mesh = BoxMesh.new(); hero.add_child(mesh); parts.append(mesh)
	parts[1].material_overlay = old
	var other := MeshInstance3D.new(); add_child(other)
	var flash := HitFlash3D.new(); hero.add_child(flash); flash.flash(0.1); await steps(3)
	var white := parts.all(func(p): return p.material_overlay is StandardMaterial3D and p.material_overlay != old and p.material_overlay.albedo_color == Color.WHITE and p.material_overlay.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED)
	flash.flash(0.1); await steps(4); var longer: bool = parts[0].material_overlay != null
	parts[2].free(); await steps(10)
	out.flash_3d = {"white": white, "longer": longer, "back": parts[0].material_overlay == null and parts[1].material_overlay == old, "other": other.material_overlay == null}
