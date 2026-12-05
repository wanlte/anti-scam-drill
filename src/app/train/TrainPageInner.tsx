import TrainClient from './TrainClient';
import TrainSetup from './TrainSetup';

export default function TrainPageInner({ params }: { params: Record<string, string> }) {
  if (params.start === '1') return <TrainClient params={params} />;

  return <TrainSetup initial={{
    scenarioId: params.scenario,
    blind: params.blind === '1',
    learnerId: params.learner,
    personaId: params.persona,
    maxTurns: params.turns ? parseInt(params.turns, 10) : 0,
  }} />;
}
