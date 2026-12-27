class_name AttackClock
extends RefCounted
## Commitment, cooldown and one queued press, all in game time.
## A queued attack waits until BOTH the commitment and the cooldown are over, so it is never refused and lost.

var commitment := 0.35 ## Seconds in which the attack cannot be interrupted.
var cooldown := 0.5 ## Seconds from one attack to the next.
var max_wait := 0.5 ## A press further ahead than this is ignored, so a long cooldown does not fire an old press.

var _committed := 0.0
var _cooling := 0.0
var _queued := false


func press() -> void:
	if maxf(_committed, _cooling) <= max_wait:
		_queued = true


func is_committed() -> bool:
	return _committed > 0.0


## Call once per physics step. Returns true on the step an attack starts.
func tick(delta: float) -> bool:
	_committed = maxf(0.0, _committed - delta)
	_cooling = maxf(0.0, _cooling - delta)
	if not _queued or _committed > 0.0 or _cooling > 0.0:
		return false
	_queued = false
	_committed = commitment
	_cooling = cooldown
	return true
