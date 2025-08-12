import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon } from 'lucide-react';
import { classService, courseService } from '@/services/api';

interface ClassRow {
  id: string;
  name: string;
  courseName?: string;
  instructorName?: string;
  startDate?: string;
  endDate?: string;
}

const AdminCalendar = () => {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Try to load all classes with course info
        const all = await classService.getAllClasses();
        if (all && all.length) {
          setClasses(
            all.map((c: any) => ({
              id: c.id,
              name: c.name,
              courseName: c.courseName,
              instructorName: c.instructorName,
              startDate: c.startDate,
              endDate: c.endDate,
            }))
          );
        } else {
          // Fallback: gather classes per course (older APIs)
          const courses = await courseService.getCoursesForAdmin?.();
          if (courses && Array.isArray(courses)) {
            const result: ClassRow[] = [];
            for (const course of courses) {
              const cls = await classService.getClassesForCourse(course.id);
              cls.forEach((c: any) =>
                result.push({
                  id: c.id,
                  name: c.name,
                  courseName: course.title,
                  instructorName: c.instructorName,
                  startDate: c.startDate,
                  endDate: c.endDate,
                })
              );
            }
            setClasses(result);
          } else {
            setClasses([]);
          }
        }
      } catch (e: any) {
        console.error(e);
        setError('Falha ao carregar turmas para o calendário.');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Calendário (Admin)</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Turmas cadastradas</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && <p>Carregando turmas...</p>}
          {error && <p className="text-red-600">{error}</p>}
          {!isLoading && !error && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Curso</TableHead>
                  <TableHead>Turma</TableHead>
                  <TableHead>Professor</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Término</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.length > 0 ? (
                  classes.map((cls) => (
                    <TableRow key={cls.id}>
                      <TableCell>{cls.courseName || '-'}</TableCell>
                      <TableCell>{cls.name}</TableCell>
                      <TableCell>{cls.instructorName || '-'}</TableCell>
                      <TableCell>{cls.startDate ? new Date(cls.startDate).toLocaleDateString() : '-'}</TableCell>
                      <TableCell>{cls.endDate ? new Date(cls.endDate).toLocaleDateString() : '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm">
                          <Link to={`/admin/class/${cls.id}/events`}>
                            <CalendarIcon className="h-4 w-4 mr-2" /> Gerenciar Eventos
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Nenhuma turma encontrada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminCalendar;