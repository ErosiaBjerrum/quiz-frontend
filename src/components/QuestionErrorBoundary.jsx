import { Component } from "react";
import QuizInterrupted from "./QuizInterrupted";

class QuestionErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <QuizInterrupted
          message="Spørgsmålet kunne ikke vises. Quizzen er blevet afbrudt."
          onHome={this.props.onHome}
        />
      );
    }

    return this.props.children;
  }
}

export default QuestionErrorBoundary;
