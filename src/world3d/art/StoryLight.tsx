/** The light for portraits and small scenes: a warm sun from the front left and a soft, lilac-blue sky. Use with a `flat` canvas. */
export function StoryLight() {
  return (
    <>
      <hemisphereLight args={['#eaf2ff', '#c3aedb', 2.0]} />
      <directionalLight position={[-3, 6, 5]} intensity={2.35} color="#fff1da" />
    </>
  )
}
