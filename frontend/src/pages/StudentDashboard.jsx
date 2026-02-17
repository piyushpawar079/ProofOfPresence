import React, { useState, useEffect } from 'react'
import { getContract, formatDate } from '../utils/blockchain'
import Loading from '../components/Loading'

const StudentDashboard = ({ account }) => {
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(null)
  const [attendanceRecords, setAttendanceRecords] = useState([])

  useEffect(() => {
    loadStudentData()
  }, [account])

  const loadStudentData = async () => {
    try {
      setLoading(true)
      const contract = await getContract()
      const classIds = await contract.getStudentClasses(account)
      
      const classesData = []
      for (let id of classIds) {
        const classInfo = await contract.getClassDetails(id)
        const attendance = await contract.calculateAttendancePercentage(account, id)
        
        classesData.push({
          id: id.toString(),
          name: classInfo[0],
          subject: classInfo[1],
          teacher: classInfo[2],
          totalClasses: attendance[0].toString(),
          present: attendance[1].toString(),
          percentage: attendance[2].toString()
        })
      }
      
      setClasses(classesData)
    } catch (error) {
      console.error("Error loading student data:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadAttendanceRecords = async (classId) => {
    try {
      setLoading(true)
      const contract = await getContract()
      const dates = await contract.getStudentAttendanceDates(account, classId)
      
      const records = []
      for (let date of dates) {
        const record = await contract.getAttendanceRecord(account, classId, date)
        records.push({
          date: date.toString(),
          isPresent: record[1],
          remarks: record[2]
        })
      }
      
      records.sort((a, b) => b.date - a.date)
      setAttendanceRecords(records)
    } catch (error) {
      console.error("Error loading attendance records:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleClassSelect = async (classData) => {
    setSelectedClass(classData)
    await loadAttendanceRecords(classData.id)
  }

  if (loading) {
    return <Loading message="Loading dashboard..." />
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Student Dashboard</h1>
          <p className="text-gray-600">View your classes and attendance records</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {classes.map((classData) => (
            <div
              key={classData.id}
              onClick={() => handleClassSelect(classData)}
              className={`bg-white rounded-lg shadow-lg p-6 cursor-pointer transform transition hover:scale-105 ${
                selectedClass?.id === classData.id ? 'ring-4 ring-indigo-500' : ''
              }`}
            >
              <h3 className="text-xl font-bold text-gray-900 mb-2">{classData.name}</h3>
              <p className="text-gray-600 mb-4">{classData.subject}</p>
              
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Attendance</span>
                  <span className="font-semibold text-gray-900">{classData.percentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      parseInt(classData.percentage) >= 75
                        ? 'bg-green-500'
                        : parseInt(classData.percentage) >= 50
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${classData.percentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="text-sm text-gray-500">
                Present: {classData.present} / {classData.totalClasses} classes
              </div>
            </div>
          ))}
        </div>

        {classes.length === 0 && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Classes Yet</h3>
            <p className="text-gray-600">You haven't been enrolled in any classes yet. Please contact your teacher.</p>
          </div>
        )}

        {selectedClass && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {selectedClass.name} - {selectedClass.subject}
              </h2>
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Total Classes: {selectedClass.totalClasses}</span>
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Present: {selectedClass.present}</span>
                </div>
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>Absent: {parseInt(selectedClass.totalClasses) - parseInt(selectedClass.present)}</span>
                </div>
              </div>
            </div>

            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Attendance</span>
                <span className={`text-2xl font-bold ${
                  parseInt(selectedClass.percentage) >= 75
                    ? 'text-green-600'
                    : parseInt(selectedClass.percentage) >= 50
                    ? 'text-yellow-600'
                    : 'text-red-600'
                }`}>
                  {selectedClass.percentage}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className={`h-4 rounded-full transition-all duration-500 ${
                    parseInt(selectedClass.percentage) >= 75
                      ? 'bg-green-500'
                      : parseInt(selectedClass.percentage) >= 50
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${selectedClass.percentage}%` }}
                ></div>
              </div>
              {parseInt(selectedClass.percentage) < 75 && (
                <p className="text-sm text-red-600 mt-2">
                  ⚠️ Warning: Attendance below 75% threshold
                </p>
              )}
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-4">Attendance History</h3>
            {attendanceRecords.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {attendanceRecords.map((record, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(record.date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.isPresent ? (
                            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              Present
                            </span>
                          ) : (
                            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                              Absent
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {record.remarks || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-gray-500">No attendance records yet</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default StudentDashboard