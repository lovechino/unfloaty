class_name HitFlash3D
extends Node
## Add it as a child of the character and call flash() when it takes damage. Paints every mesh of that
## character in one flat colour and then gives each mesh back what it had.

@export var colour := Color.WHITE

var _left := 0.0
var _before := {}


## A second hit during the flash makes it last longer; it never saves the flash as the normal look.
func flash(seconds := 0.08) -> void:
	if _left <= 0.0:
		var paint := StandardMaterial3D.new()
		paint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED # flat: light and shadow do not show
		paint.albedo_color = colour
		for mesh: MeshInstance3D in get_parent().find_children("*", "MeshInstance3D", true, false):
			_before[mesh] = mesh.material_overlay
			mesh.material_overlay = paint
	_left = maxf(_left, seconds)


func _process(delta: float) -> void:
	if _left <= 0.0:
		return
	_left -= delta
	if _left > 0.0:
		return
	for mesh in _before:
		if is_instance_valid(mesh): # a weapon may have been dropped meanwhile
			mesh.material_overlay = _before[mesh]
	_before.clear()
