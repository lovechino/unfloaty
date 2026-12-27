class_name Hitstop
extends Node
## Freezes only the characters in a hit. Add one to the scene and call freeze([attacker, target], 0.08).
## Freezing someone who is already frozen makes it last longer; it never saves the frozen state by mistake.
## Timers in the characters must count down with delta in _physics_process(). Timer nodes keep running.

var _frozen := {}


func _init() -> void:
	process_physics_priority = -1 # wake characters before they take their step


func is_frozen(node: Node) -> bool:
	return _frozen.has(node.get_instance_id())


func freeze(nodes: Array, seconds: float) -> void:
	for node: Node in nodes:
		var id := node.get_instance_id()
		if not _frozen.has(id):
			var animations := []
			for kind in ["AnimationPlayer", "AnimatedSprite2D"]:
				for a in node.find_children("*", kind, true, false):
					animations.append([a, a.speed_scale])
					a.speed_scale = 0.0
			_frozen[id] = {"left": 0.0, "physics": node.is_physics_processing(), "process": node.is_processing(), "animations": animations}
			node.set_physics_process(false) # velocity is kept
			node.set_process(false)
		_frozen[id].left = maxf(_frozen[id].left, seconds)


func _physics_process(delta: float) -> void:
	for id in _frozen.keys():
		var saved: Dictionary = _frozen[id]
		saved.left -= delta
		if saved.left > 0.0:
			continue
		_frozen.erase(id)
		if not is_instance_id_valid(id): # removed while frozen
			continue
		var node: Node = instance_from_id(id)
		node.set_physics_process(saved.physics)
		node.set_process(saved.process)
		for a in saved.animations:
			if is_instance_valid(a[0]):
				a[0].speed_scale = a[1]
