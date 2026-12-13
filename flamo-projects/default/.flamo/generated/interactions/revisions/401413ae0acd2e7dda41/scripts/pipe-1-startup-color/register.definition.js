import { defineNodeScript } from '/vendor/flamo-runtime/index.es.js';
// Consume the existing managed behavior's startup color; do not own its animation.
export default defineNodeScript({
    setup(_props, ctx) {
        const initialState = ctx.behavior('hmi.pipe-flow')?.binding.options?.initialState;
        if (!initialState || typeof initialState !== 'object' || !('color' in initialState))
            return;
        const color = initialState.color;
        if (typeof color !== 'string')
            return;
        let disposed = false;
        ctx.dispose(() => { disposed = true; });
        // The managed script remains first in the node's script list.
        void ctx.nextFrame().then(() => {
            if (!disposed)
                ctx.call('setFlowState', { color });
        });
    },
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2NyaXB0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsic2NyaXB0LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLE9BQU8sRUFBRSxnQkFBZ0IsRUFBRSxNQUFNLG1DQUFtQyxDQUFDO0FBRXJFLG1GQUFtRjtBQUNuRixlQUFlLGdCQUFnQixDQUFDO0lBQzlCLEtBQUssQ0FBQyxNQUFNLEVBQUUsR0FBRztRQUNmLE1BQU0sWUFBWSxHQUFHLEdBQUcsQ0FBQyxRQUFRLENBQUMsZUFBZSxDQUFDLEVBQUUsT0FBTyxDQUFDLE9BQU8sRUFBRSxZQUFZLENBQUM7UUFDbEYsSUFBSSxDQUFDLFlBQVksSUFBSSxPQUFPLFlBQVksS0FBSyxRQUFRLElBQUksQ0FBQyxDQUFDLE9BQU8sSUFBSSxZQUFZLENBQUM7WUFBRSxPQUFPO1FBQzVGLE1BQU0sS0FBSyxHQUFHLFlBQVksQ0FBQyxLQUFLLENBQUM7UUFDakMsSUFBSSxPQUFPLEtBQUssS0FBSyxRQUFRO1lBQUUsT0FBTztRQUN0QyxJQUFJLFFBQVEsR0FBRyxLQUFLLENBQUM7UUFDckIsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLEVBQUUsR0FBRyxRQUFRLEdBQUcsSUFBSSxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUM7UUFDeEMsOERBQThEO1FBQzlELEtBQUssR0FBRyxDQUFDLFNBQVMsRUFBRSxDQUFDLElBQUksQ0FBQyxHQUFHLEVBQUU7WUFDN0IsSUFBSSxDQUFDLFFBQVE7Z0JBQUUsR0FBRyxDQUFDLElBQUksQ0FBQyxjQUFjLEVBQUUsRUFBRSxLQUFLLEVBQUUsQ0FBQyxDQUFDO1FBQ3JELENBQUMsQ0FBQyxDQUFDO0lBQ0wsQ0FBQztDQUNGLENBQUMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGRlZmluZU5vZGVTY3JpcHQgfSBmcm9tICcvdmVuZG9yL2ZsYW1vLXJ1bnRpbWUvaW5kZXguZXMuanMnO1xuXG4vLyBDb25zdW1lIHRoZSBleGlzdGluZyBtYW5hZ2VkIGJlaGF2aW9yJ3Mgc3RhcnR1cCBjb2xvcjsgZG8gbm90IG93biBpdHMgYW5pbWF0aW9uLlxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lTm9kZVNjcmlwdCh7XG4gIHNldHVwKF9wcm9wcywgY3R4KSB7XG4gICAgY29uc3QgaW5pdGlhbFN0YXRlID0gY3R4LmJlaGF2aW9yKCdobWkucGlwZS1mbG93Jyk/LmJpbmRpbmcub3B0aW9ucz8uaW5pdGlhbFN0YXRlO1xuICAgIGlmICghaW5pdGlhbFN0YXRlIHx8IHR5cGVvZiBpbml0aWFsU3RhdGUgIT09ICdvYmplY3QnIHx8ICEoJ2NvbG9yJyBpbiBpbml0aWFsU3RhdGUpKSByZXR1cm47XG4gICAgY29uc3QgY29sb3IgPSBpbml0aWFsU3RhdGUuY29sb3I7XG4gICAgaWYgKHR5cGVvZiBjb2xvciAhPT0gJ3N0cmluZycpIHJldHVybjtcbiAgICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgICBjdHguZGlzcG9zZSgoKSA9PiB7IGRpc3Bvc2VkID0gdHJ1ZTsgfSk7XG4gICAgLy8gVGhlIG1hbmFnZWQgc2NyaXB0IHJlbWFpbnMgZmlyc3QgaW4gdGhlIG5vZGUncyBzY3JpcHQgbGlzdC5cbiAgICB2b2lkIGN0eC5uZXh0RnJhbWUoKS50aGVuKCgpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQpIGN0eC5jYWxsKCdzZXRGbG93U3RhdGUnLCB7IGNvbG9yIH0pO1xuICAgIH0pO1xuICB9LFxufSk7XG4iXX0=