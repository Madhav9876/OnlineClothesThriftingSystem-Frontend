import React from 'react';

export function Select({ options, ...props }) {
  return (
    <select {...props}>
      <option value="">All</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}
